import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

// Runs scripts/check-tests-kept.sh in a throwaway git repo. The base commit has one
// test file; each test changes it on a branch and checks the verdict.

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
});
