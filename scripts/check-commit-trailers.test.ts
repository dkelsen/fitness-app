import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

// Runs scripts/check-commit-trailers.sh in a throwaway git repo. Each test makes
// commits on a branch off main and checks the verdict.

const script = resolve(import.meta.dirname, 'check-commit-trailers.sh');
const run = promisify(execFile);

let dir: string;
let n = 0;

async function git(...args: string[]) {
	await run('git', args, { cwd: dir });
}

async function commit(message: string) {
	await writeFile(join(dir, `file-${n++}.txt`), 'x\n');
	await git('add', '.');
	await git('commit', '--quiet', '-m', message);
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
	dir = await mkdtemp(join(tmpdir(), 'fitally-trailers-'));
	await git('init', '--quiet', '--initial-branch=main');
	await git('config', 'user.email', 'test@example.com');
	await git('config', 'user.name', 'Test');
	// An AI trailer already on main is not this branch's problem.
	await commit('base\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>');
	await git('switch', '--quiet', '-c', 'change');
});

afterEach(async () => {
	await rm(dir, { recursive: true, force: true });
});

describe('check-commit-trailers.sh', () => {
	it('passes when no commit on the branch has an AI trailer', async () => {
		await commit('feat: add a page\n\nRefs #1');
		await commit('fix: a bug\n\nCo-authored-by: Jane Doe <jane@example.com>');
		const result = await check();
		expect(result.code).toBe(0);
	});

	it('fails on a Claude Co-Authored-By trailer and names the commit', async () => {
		await commit('feat: ok');
		await commit('feat: add a page\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>');
		const result = await check();
		expect(result.code).toBe(1);
		expect(result.output).toContain('feat: add a page');
		expect(result.output).not.toContain('feat: ok');
	});

	it('fails on any trailer with an anthropic.com address, in any capitals', async () => {
		await commit('chore: x\n\nco-authored-by: Some Bot <noreply@Anthropic.com>');
		expect((await check()).code).toBe(1);
	});

	it('fails on the Generated with Claude Code line', async () => {
		await commit('chore: x\n\n🤖 Generated with [Claude Code](https://claude.com/claude-code)');
		expect((await check()).code).toBe(1);
	});

	it('ignores "Claude" in the message outside a trailer', async () => {
		await commit('docs: explain how Claude Code runs the stop hook');
		expect((await check()).code).toBe(0);
	});
});
