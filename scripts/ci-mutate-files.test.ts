import { execFile } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const script = resolve(import.meta.dirname, 'ci-mutate-files.sh');
const config = resolve(import.meta.dirname, '../stryker.config.json');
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

async function files(range = 'main...HEAD') {
	const { stdout } = await run('bash', [script, range], { cwd: dir });
	return stdout;
}

beforeEach(async () => {
	dir = await mkdtemp(join(tmpdir(), 'fitally-mutate-files-'));
	await git('init', '--quiet', '--initial-branch=main');
	await git('config', 'user.email', 'test@example.com');
	await git('config', 'user.name', 'Test');
	await copyFile(config, join(dir, 'stryker.config.json'));
	await write('src/lib/sync/old.ts', 'export {};\n');
	await git('add', '.');
	await git('commit', '--quiet', '-m', 'base');
	await git('switch', '--quiet', '-c', 'change');
});

afterEach(async () => {
	await rm(dir, { recursive: true, force: true });
});

describe('ci-mutate-files.sh', () => {
	it('prints the changed files that Stryker mutates, on one line with commas', async () => {
		await commit(
			'src/lib/server/auth.ts',
			'src/lib/server/db/schema.ts',
			'src/lib/sync/merge.ts',
			'src/lib/exercises/equipment.ts'
		);

		expect(await files()).toBe(
			'src/lib/exercises/equipment.ts,src/lib/server/auth.ts,src/lib/server/db/schema.ts,src/lib/sync/merge.ts\n'
		);
	});

	it('leaves out tests, the generated auth schema and other files', async () => {
		await commit(
			'src/lib/sync/merge.ts',
			'src/lib/sync/merge.test.ts',
			'src/lib/server/db/auth-schema.ts',
			'src/lib/exercises/starters.ts',
			'src/lib/sync/Status.svelte',
			'src/lib/sync/README.md',
			'src/lib/ui/button.ts',
			'src/routes/+page.server.ts',
			'scripts/lib/server/x.ts'
		);

		expect(await files()).toBe('src/lib/sync/merge.ts\n');
	});

	it('prints an empty line when no file to mutate changed', async () => {
		await commit('README.md', 'src/routes/+page.ts');

		expect(await files()).toBe('\n');
	});

	it('leaves out deleted files', async () => {
		await git('rm', '--quiet', 'src/lib/sync/old.ts');
		await git('commit', '--quiet', '-m', 'delete');

		expect(await files()).toBe('\n');
	});

	it('prints the new path of a renamed file', async () => {
		await git('mv', 'src/lib/sync/old.ts', 'src/lib/sync/new.ts');
		await git('commit', '--quiet', '-m', 'rename');

		expect(await files()).toBe('src/lib/sync/new.ts\n');
	});

	it('reads the files to mutate from stryker.config.json', async () => {
		const parsed = JSON.parse(await readFile(config, 'utf8')) as { mutate: string[] };
		parsed.mutate = ['src/lib/server/**/*.ts', '!src/lib/server/skip.ts'];
		await writeFile(join(dir, 'stryker.config.json'), JSON.stringify(parsed));
		await commit('src/lib/server/auth.ts', 'src/lib/server/skip.ts', 'src/lib/sync/merge.ts');

		expect(await files()).toBe('src/lib/server/auth.ts\n');
	});

	it('fails when git cannot compare the commits', async () => {
		await expect(files(`${'1'.repeat(40)}...HEAD`)).rejects.toThrow();
	});
});
