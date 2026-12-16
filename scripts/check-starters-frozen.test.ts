import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

// Runs scripts/check-starters-frozen.sh in a throwaway git repo. The base commit has
// two shipped starters; each test changes the list on a branch and checks the verdict.

const script = resolve(import.meta.dirname, 'check-starters-frozen.sh');
const run = promisify(execFile);
const path = 'src/lib/exercises/starters.shipped.jsonl';

const squat = '{"id":"a","fields":{"name":"Squat"}}';
const plank = '{"id":"b","fields":{"name":"Plank"}}';

let dir: string;

async function git(...args: string[]) {
	await run('git', args, { cwd: dir });
}

async function writeShipped(...lines: string[]) {
	await writeFile(join(dir, path), lines.map((line) => `${line}\n`).join(''));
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
	dir = await mkdtemp(join(tmpdir(), 'fitally-starters-frozen-'));
	await git('init', '--quiet', '--initial-branch=main');
	await git('config', 'user.email', 'test@example.com');
	await git('config', 'user.name', 'Test');
	await mkdir(join(dir, 'src/lib/exercises'), { recursive: true });
	await writeShipped(squat, plank);
	await git('add', '.');
	await git('commit', '--quiet', '-m', 'base');
	await git('switch', '--quiet', '-c', 'change');
});

afterEach(async () => {
	await rm(dir, { recursive: true, force: true });
});

describe('check-starters-frozen.sh', () => {
	it('passes when starters are added at the end', async () => {
		await writeShipped(squat, plank, '{"id":"c","fields":{"name":"Lunge"}}');

		const { code, output } = await check();

		expect(code).toBe(0);
		expect(output).toContain('Starters frozen');
	});

	it('fails when a shipped starter is changed', async () => {
		await writeShipped('{"id":"a","fields":{"name":"Back Squat"}}', plank);

		const { code, output } = await check();

		expect(code).toBe(1);
		expect(output).toContain(squat);
	});

	it('fails when a shipped starter is removed', async () => {
		await writeShipped(squat);

		const { code, output } = await check();

		expect(code).toBe(1);
		expect(output).toContain(plank);
	});

	it('fails when the file is deleted', async () => {
		await git('rm', '--quiet', path);

		const { code, output } = await check();

		expect(code).toBe(1);
		expect(output).toContain(squat);
	});

	it('passes when the base has no shipped starters yet', async () => {
		await git('switch', '--quiet', '--orphan', 'empty');
		await git('commit', '--quiet', '--allow-empty', '-m', 'empty base');
		await git('branch', '--quiet', '-f', 'main', 'empty');
		await git('switch', '--quiet', '-c', 'first');
		await mkdir(join(dir, 'src/lib/exercises'), { recursive: true });
		await writeShipped(squat);
		await git('add', '.');
		await git('commit', '--quiet', '-m', 'first starters');

		const { code } = await check();

		expect(code).toBe(0);
	});
});
