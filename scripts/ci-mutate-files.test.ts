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

function lines(count: number, changed: number[] = []) {
	return Array.from({ length: count }, (_, i) =>
		changed.includes(i + 1) ? `changed ${i + 1}\n` : `line ${i + 1}\n`
	).join('');
}

async function edit(path: string, before: string, after: string) {
	await write(path, before);
	await git('add', '--all');
	await git('commit', '--quiet', '-m', 'before');
	await write(path, after);
	await git('add', '--all');
	await git('commit', '--quiet', '-m', 'after');
	return files('HEAD~1...HEAD');
}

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

	it('lists only the changed lines of a changed file, as a Stryker line range', async () => {
		expect(await edit('src/lib/sync/store.ts', lines(20), lines(20, [4, 5]))).toBe(
			'src/lib/sync/store.ts:4-5\n'
		);
	});

	it('joins changes at most 3 lines apart into one range', async () => {
		expect(await edit('src/lib/sync/store.ts', lines(30), lines(30, [2, 6, 11, 20]))).toBe(
			'src/lib/sync/store.ts:2-6,src/lib/sync/store.ts:11-11,src/lib/sync/store.ts:20-20\n'
		);
	});

	it('lists lines added to a changed file', async () => {
		const before = lines(10);
		const after = before.replace('line 5\n', 'line 5\nnew a\nnew b\n');

		expect(await edit('src/lib/sync/store.ts', before, after)).toBe('src/lib/sync/store.ts:6-7\n');
	});

	it('leaves out a change that only deletes lines', async () => {
		const before = lines(10);
		const after = before.replace('line 5\n', '');

		expect(await edit('src/lib/sync/store.ts', before, after)).toBe('\n');
	});

	it('lists a new file whole, by its path', async () => {
		await commit('src/lib/sync/store.ts');

		expect(await files('HEAD~1...HEAD')).toBe('src/lib/sync/store.ts\n');
	});
});
