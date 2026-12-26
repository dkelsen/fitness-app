import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { sandbox, type Sandbox } from './test-sandbox';

const script = resolve(import.meta.dirname, 'check-tests-kept.sh');
const run = promisify(execFile);

const original = `it('adds', () => {
	expect(add(1, 2)).toBe(3);
	expect(add(0, 0)).toBe(0);
});
test('subtracts', () => {
	expect(sub(3, 2)).toBe(1);
});
it.each([
	[1, 2],
	[2, 4]
])('doubles %i', (n, twice) => {
	expect(double(n)).toBe(twice);
});
`;
const subtracts = /test\('subtracts'[\s\S]*?\n}\);\n/;
const doubles = /it\.each[\s\S]*?\n}\);\n/;
const outline = / {2}@limit @domain[\s\S]*/;

const feature = `Feature: Adding

  @nominal @domain
  Scenario: Two small numbers
    Given the numbers 1 and 2
    When they are added
    Then the sum is 3

  @limit @domain
  Scenario Outline: Adding zero
    Given the number <n>
    When 0 is added
    Then the sum is <n>

    Examples:
      | n  |
      | 0  |
      | 7  |
`;

let dir: string;

async function git(...args: string[]) {
	await run('git', args, { cwd: dir });
}

async function change(file: string, from: string | RegExp, to: string) {
	const path = join(dir, file);
	await writeFile(path, (await readFile(path, 'utf8')).replace(from, to));
}

async function check(env: Record<string, string> = {}) {
	try {
		const { stdout } = await run('bash', [script, 'main'], {
			cwd: dir,
			env: { ...process.env, PR_NUMBER: '', ...env }
		});
		return { code: 0, output: stdout };
	} catch (error) {
		const { code, stderr } = error as { code: number; stderr: string };
		return { code, output: stderr };
	}
}

beforeEach(async () => {
	dir = await mkdtemp(join(tmpdir(), 'fitally-tests-kept-'));
	await git('init', '--quiet', '--initial-branch=main');
	await git('config', 'user.email', 'test@example.com');
	await git('config', 'user.name', 'Test');
	await writeFile(join(dir, 'math.test.ts'), original);
	await writeFile(join(dir, 'math.ts'), 'export {};\n');
	await writeFile(join(dir, 'adding.feature'), feature);
	await git('add', '.');
	await git('commit', '--quiet', '-m', 'base');
	await git('switch', '--quiet', '-c', 'change');
});

afterEach(async () => {
	await rm(dir, { recursive: true, force: true });
});

describe('check-tests-kept.sh', () => {
	it('passes when tests are added and assertions change', async () => {
		await change('math.test.ts', '\texpect(add(0, 0)).toBe(0);\n', '');
		await change('math.test.ts', /$/, "it('more', () => { expect(1).toBe(1); });\n");
		await change('adding.feature', 'Given the numbers 1 and 2', 'Given the numbers 2 and 1');

		const { code, output } = await check();

		expect(code).toBe(0);
		expect(output).toContain('Tests kept');
	});

	it.each(['math.test.ts', 'adding.feature'])('fails when %s is deleted', async (file) => {
		await git('rm', '--quiet', file);

		const { code, output } = await check();

		expect(code).toBe(1);
		expect(output).toContain(`${file}: deleted`);
		expect(output).toContain("needs the Owner's approving review in GitHub");
	});

	it('fails when a test is removed, also when another file gets a new one', async () => {
		await change('math.test.ts', subtracts, '');
		await writeFile(join(dir, 'more.test.ts'), "it('multiplies', () => {});\n");
		await git('add', '.');

		const { code, output } = await check();

		expect(code).toBe(1);
		expect(output).toContain('math.test.ts: tests went from 3 to 2');
	});

	it.each([
		['Scenario', / {2}Scenario: Two small numbers[\s\S]*?\n\n/],
		['Examples row', '      | 7  |\n']
	])('fails when a %s is removed', async (_, removed) => {
		await change('adding.feature', removed, '');

		const { code, output } = await check();

		expect(code).toBe(1);
		expect(output).toContain('adding.feature: tests went from 3 to 2');
	});

	it('passes when tests and Scenarios move to another file', async () => {
		await change('math.test.ts', subtracts, '');
		await change('math.test.ts', doubles, '');
		await writeFile(
			join(dir, 'more.test.ts'),
			`${subtracts.exec(original)![0]}${doubles.exec(original)![0]}`
		);
		await change('adding.feature', outline, '');
		await writeFile(join(dir, 'zero.feature'), `Feature: Zero\n\n${outline.exec(feature)![0]}`);
		await git('add', '.');

		expect(await check()).toMatchObject({ code: 0 });
	});

	it('lets one new test excuse only one lost test of the same name', async () => {
		const renders = "it('renders', () => {});\n";
		for (const name of ['a', 'b', 'c']) await writeFile(join(dir, `${name}.test.ts`), renders);
		await git('add', '.');
		await git('commit', '--quiet', '-m', 'renders');
		await git('branch', '--quiet', '-f', 'main', 'HEAD');
		for (const name of ['a', 'b', 'c']) await writeFile(join(dir, `${name}.test.ts`), '');
		await writeFile(join(dir, 'new.test.ts'), renders.repeat(2));
		await git('add', '.');

		const { code, output } = await check();

		expect(code).toBe(1);
		expect(output.match(/tests went from 1 to 0/g)).toHaveLength(1);

		await writeFile(join(dir, 'new.test.ts'), renders.repeat(3));
		expect((await check()).code).toBe(0);
	});

	it('compares a renamed test file with its old content', async () => {
		await git('mv', 'math.test.ts', 'arithmetic.test.ts');
		expect((await check()).code).toBe(0);

		await change('arithmetic.test.ts', subtracts, '');

		const { code, output } = await check();

		expect(code).toBe(1);
		expect(output).toContain('arithmetic.test.ts: tests went from 3 to 2');
	});

	it.each(['skip', 'todo', 'fixme', 'only'])('fails when a test gets .%s', async (modifier) => {
		await change('math.test.ts', "test('subtracts'", `test.${modifier}('subtracts'`);

		const { code, output } = await check();

		expect(code).toBe(1);
		expect(output).toContain('math.test.ts: skipped or only tests went from 0 to 1');
	});

	it('fails when a new file has a skipped test', async () => {
		await writeFile(join(dir, 'more.e2e.ts'), "test.skip('opens', () => {});\n");
		await git('add', '.');

		expect((await check()).code).toBe(1);
	});

	it.each([
		'@skip',
		'@todo',
		'@wip',
		'@fails',
		'@failing',
		'@should-fail',
		'@SKIP',
		'@Wip',
		'@Should-Fail',
		'@slow@skip'
	])('fails when a scenario is tagged %s', async (tag) => {
		await writeFile(
			join(dir, 'adding.feature'),
			feature.replace('@nominal @domain', `@nominal @domain ${tag}`)
		);

		const { code, output } = await check();

		expect(code).toBe(1);
		expect(output).toContain('adding.feature: skipped or only tests went from 0 to 1');
	});
});

describe('check-tests-kept.sh on a PR', () => {
	const head = '0123456789abcdef0123456789abcdef01234567';
	let box: Sandbox;

	const checkPr = () =>
		check({
			PATH: `${box.bin}:${process.env.PATH}`,
			GITHUB_REPOSITORY: 'the-owner/repo',
			GITHUB_REPOSITORY_OWNER: 'the-owner',
			PR_NUMBER: '7',
			HEAD_SHA: head
		});

	const approval = (commit_id: string) => [
		{
			user: { login: 'the-owner' },
			state: 'APPROVED',
			commit_id,
			submitted_at: '2026-01-01T10:00:00Z'
		}
	];

	beforeEach(async () => {
		box = await sandbox('fitally-tests-kept-pr-');
		await box.fake('gh', `echo "$*" >>"${box.dir}/calls"\ncat "${box.responses}/reviews"`);
	});

	afterEach(async () => {
		await box.remove();
	});

	it('passes without a review when no tests are lost', async () => {
		expect((await checkPr()).code).toBe(0);
		expect(await box.calls()).toEqual([]);
	});

	it('passes when the owner approved the newest commit', async () => {
		await git('rm', '--quiet', 'math.test.ts');
		await box.respond('reviews', approval(head));

		const { code, output } = await checkPr();

		expect(code).toBe(0);
		expect(output).toContain('The Owner approved this commit');
	});

	it('lists the problems when the owner approved only an older commit', async () => {
		await git('rm', '--quiet', 'math.test.ts');
		await box.respond('reviews', approval('fedcba9876543210fedcba9876543210fedcba98'));

		const { code, output } = await checkPr();

		expect(code).toBe(1);
		expect(output).toContain('math.test.ts: deleted');
		expect(output).toContain("needs the Owner's approving review in GitHub");
	});

	it('fails with a clear error when the reviews cannot be read', async () => {
		await git('rm', '--quiet', 'math.test.ts');
		await box.fake('gh', 'echo "HTTP 502" >&2\nexit 1');

		const { code, output } = await checkPr();

		expect(code).toBe(1);
		expect(output).toContain('math.test.ts: deleted');
		expect(output).toContain('Cannot read the reviews of PR 7');
	});
});
