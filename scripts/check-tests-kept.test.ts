import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const script = resolve(import.meta.dirname, 'check-tests-kept.sh');
const run = promisify(execFile);

const original = `it('adds', () => {
	expect(add(1, 2)).toBe(3);
	expect(add(0, 0)).toBe(0);
});
test('subtracts', () => {
	expect(sub(3, 2)).toBe(1);
});
`;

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

async function check() {
	try {
		const { stdout } = await run('bash', [script, 'main'], { cwd: dir });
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
	it('passes when tests are added and other files change', async () => {
		await writeFile(
			join(dir, 'math.test.ts'),
			`${original}it('more', () => { expect(1).toBe(1); });\n`
		);
		await writeFile(join(dir, 'math.ts'), 'export const x = 1;\n');

		const { code, output } = await check();

		expect(code).toBe(0);
		expect(output).toContain('Tests kept');
	});

	it('fails when a test file is deleted', async () => {
		await git('rm', '--quiet', 'math.test.ts');

		const { code, output } = await check();

		expect(code).toBe(1);
		expect(output).toContain('math.test.ts: deleted');
	});

	it('fails when a test is removed', async () => {
		await writeFile(join(dir, 'math.test.ts'), original.replace(/test\('subtracts'[\s\S]*$/, ''));

		const { code, output } = await check();

		expect(code).toBe(1);
		expect(output).toContain('math.test.ts: tests went from 2 to 1');
	});

	it('fails when an assertion is removed', async () => {
		await writeFile(
			join(dir, 'math.test.ts'),
			original.replace('\texpect(add(0, 0)).toBe(0);\n', '')
		);

		const { code, output } = await check();

		expect(code).toBe(1);
		expect(output).toContain('math.test.ts: asserts went from 3 to 2');
	});

	it('fails when a test is skipped', async () => {
		await writeFile(
			join(dir, 'math.test.ts'),
			original.replace("test('subtracts'", "test.skip('subtracts'")
		);

		const { code, output } = await check();

		expect(code).toBe(1);
		expect(output).toContain('math.test.ts: skipped tests went from 0 to 1');
		expect(output).toContain('tests-reduced');
	});

	it('compares a renamed test file with its old content', async () => {
		await git('mv', 'math.test.ts', 'arithmetic.test.ts');
		await git('commit', '--quiet', '-m', 'rename');

		expect((await check()).code).toBe(0);

		await writeFile(
			join(dir, 'arithmetic.test.ts'),
			original.replace(/test\('subtracts'[\s\S]*$/, '')
		);

		const { code, output } = await check();

		expect(code).toBe(1);
		expect(output).toContain('arithmetic.test.ts: tests went from 2 to 1');
	});

	it('passes when a scenario is added to a feature file', async () => {
		await writeFile(
			join(dir, 'adding.feature'),
			`${feature}
  @nominal @domain
  Scenario: Two large numbers
    Given the numbers 100 and 200
    When they are added
    Then the sum is 300
`
		);

		expect((await check()).code).toBe(0);
	});

	it('fails when a scenario is removed from a feature file', async () => {
		await writeFile(
			join(dir, 'adding.feature'),
			feature.replace(/ {2}@nominal @domain\n {2}Scenario: Two small numbers[\s\S]*?\n\n/, '')
		);

		const { code, output } = await check();

		expect(code).toBe(1);
		expect(output).toContain('adding.feature: tests went from 4 to 3');
	});

	it('fails when an Examples row is removed', async () => {
		await writeFile(join(dir, 'adding.feature'), feature.replace('      | 7  |\n', ''));

		const { code, output } = await check();

		expect(code).toBe(1);
		expect(output).toContain('adding.feature: tests went from 4 to 3');
	});

	it('fails when a feature file is deleted', async () => {
		await git('rm', '--quiet', 'adding.feature');

		const { code, output } = await check();

		expect(code).toBe(1);
		expect(output).toContain('adding.feature: deleted');
	});

	it('fails when a scenario is tagged @ignore', async () => {
		await writeFile(
			join(dir, 'adding.feature'),
			feature.replace('@nominal @domain', '@nominal @domain @ignore')
		);

		const { code, output } = await check();

		expect(code).toBe(1);
		expect(output).toContain('adding.feature: skipped tests went from 0 to 1');
	});

	it('fails when a scenario is skipped in its test file', async () => {
		const steps = `describeFeature(feature, ({ Scenario }) => {
	Scenario('Two small numbers', ({ Then }) => {
		Then('the sum is 3', () => {
			expect(add(1, 2)).toBe(3);
		});
	});
});
`;
		await writeFile(join(dir, 'adding.feature.test.ts'), steps);
		await git('add', '.');
		await git('commit', '--quiet', '-m', 'steps');
		await git('branch', '--quiet', '-f', 'main', 'HEAD');
		await writeFile(
			join(dir, 'adding.feature.test.ts'),
			steps.replace("Scenario('Two", `${['Scenario', 'skip'].join('.')}('Two`)
		);

		const { code, output } = await check();

		expect(code).toBe(1);
		expect(output).toContain('adding.feature.test.ts: skipped tests went from 0 to 1');
	});

	it('fails when a scenario is removed from its test file', async () => {
		const steps = `describeFeature(feature, ({ Scenario }) => {
	Scenario('Two small numbers', ({ Then }) => {
		Then('the sum is 3', () => {
			expect(add(1, 2)).toBe(3);
		});
	});
	Scenario('Two large numbers', ({ Then }) => {
		Then('the sum is 300', () => {
			expect(add(100, 200)).toBe(300);
		});
	});
});
`;
		await writeFile(join(dir, 'adding.feature.test.ts'), steps);
		await git('add', '.');
		await git('commit', '--quiet', '-m', 'steps');
		await git('branch', '--quiet', '-f', 'main', 'HEAD');
		await writeFile(
			join(dir, 'adding.feature.test.ts'),
			steps.replace(/\tScenario\('Two large[\s\S]*?\n\t\}\);\n/, '')
		);

		const { code, output } = await check();

		expect(code).toBe(1);
		expect(output).toContain('adding.feature.test.ts: tests went from 2 to 1');
	});
});
