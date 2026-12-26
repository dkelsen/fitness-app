import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const script = resolve(import.meta.dirname, 'ci-changed-code.sh');
const run = promisify(execFile);

let dir: string;

async function git(...args: string[]) {
	const { stdout } = await run('git', args, { cwd: dir });
	return stdout.trim();
}

async function write(path: string, content = 'changed\n') {
	await mkdir(dirname(join(dir, path)), { recursive: true });
	await writeFile(join(dir, path), content);
}

async function commit(...paths: string[]) {
	for (const path of paths) await write(path);
	await git('add', '--all');
	await git('commit', '--quiet', '-m', 'change');
}

async function check(range = 'main...HEAD') {
	const { stdout, stderr } = await run('bash', [script, range], { cwd: dir });
	return { result: stdout.trim(), log: stderr };
}

beforeEach(async () => {
	dir = await mkdtemp(join(tmpdir(), 'fitally-changed-code-'));
	await git('init', '--quiet', '--initial-branch=main');
	await git('config', 'user.email', 'test@example.com');
	await git('config', 'user.name', 'Test');
	await write('src/app.ts', 'export {};\n');
	await write('docs/guide.md', 'guide\n');
	await git('add', '.');
	await git('commit', '--quiet', '-m', 'base');
	await git('switch', '--quiet', '-c', 'change');
});

afterEach(async () => {
	await rm(dir, { recursive: true, force: true });
});

describe('ci-changed-code.sh', () => {
	it('prints false when only docs and agent files change', async () => {
		await commit(
			'README.md',
			'DESIGN.md',
			'e2e/fake-google/README.md',
			'docs/adr/0009-new.md',
			'docs/diagram.svg',
			'.agents/skills/pr/SKILL.md',
			'.agents/skills/pr/run.sh',
			'.pi/agents/reviewer.md',
			'skills-lock.json'
		);

		const { result, log } = await check();

		expect(result).toBe('false');
		expect(log).toContain('Only docs or agent files changed');
	});

	it('prints true when app code changes', async () => {
		await commit('src/app.ts');

		const { result, log } = await check();

		expect(result).toBe('true');
		expect(log).toContain('src/app.ts');
	});

	it('prints true when app code changes together with docs', async () => {
		await commit('README.md', 'package.json');

		expect((await check()).result).toBe('true');
	});

	it.each([
		'.github/workflows/ci.yml',
		'scripts/ci-changed-code.sh',
		'pnpm-lock.yaml',
		'playwright.config.ts',
		'Dockerfile',
		'e2e/sync.e2e.ts',
		'.pi/extensions/guard.ts',
		'.pi/settings.json',
		'tools/skills-lock.json'
	])('prints true when %s changes', async (path) => {
		await commit(path);

		expect((await check()).result).toBe('true');
	});

	it('prints true when a code file is deleted', async () => {
		await git('rm', '--quiet', 'src/app.ts');
		await git('commit', '--quiet', '-m', 'delete');

		expect((await check()).result).toBe('true');
	});

	it('prints true when a code file moves into docs', async () => {
		await git('mv', 'src/app.ts', 'docs/app.md');
		await git('commit', '--quiet', '-m', 'move');

		expect((await check()).result).toBe('true');
	});

	it('compares a PR with the point where it left main', async () => {
		await commit('docs/guide.md');
		await git('switch', '--quiet', 'main');
		await commit('src/app.ts');
		await git('switch', '--quiet', 'change');

		expect((await check('main...HEAD')).result).toBe('false');
	});

	it('compares two commits of a push', async () => {
		const before = await git('rev-parse', 'HEAD');
		await commit('README.md');
		const after = await git('rev-parse', 'HEAD');

		expect((await check(`${before}..${after}`)).result).toBe('false');

		await commit('src/app.ts');
		const last = await git('rev-parse', 'HEAD');

		expect((await check(`${after}..${last}`)).result).toBe('true');
	});

	it('prints true when the push has no commit before it', async () => {
		await commit('README.md');
		const after = await git('rev-parse', 'HEAD');

		const { result, log } = await check(`${'0'.repeat(40)}..${after}`);

		expect(result).toBe('true');
		expect(log).toContain('Cannot compare');
	});

	it('prints true when the commit before the push is not in the history', async () => {
		await commit('README.md');
		const after = await git('rev-parse', 'HEAD');

		const { result, log } = await check(`${'1'.repeat(40)}..${after}`);

		expect(result).toBe('true');
		expect(log).toContain('Cannot compare');
	});

	it('prints true when nothing changed', async () => {
		expect((await check()).result).toBe('true');
	});
});
