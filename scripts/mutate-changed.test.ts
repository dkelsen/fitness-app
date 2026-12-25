import { execFile } from 'node:child_process';
import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const script = resolve(import.meta.dirname, 'mutate-changed.sh');
const run = promisify(execFile);

let dir: string;

async function git(...args: string[]) {
	await run('git', args, { cwd: dir });
}

async function mutateChanged() {
	const { stdout } = await run('bash', [script, 'main...HEAD'], {
		cwd: dir,
		env: { ...process.env, PATH: `${join(dir, 'bin')}:${process.env.PATH}` }
	});
	return stdout;
}

beforeEach(async () => {
	dir = await mkdtemp(join(tmpdir(), 'fitally-mutate-changed-'));
	await git('init', '--quiet', '--initial-branch=main');
	await git('config', 'user.email', 'test@example.com');
	await git('config', 'user.name', 'Test');
	await writeFile(
		join(dir, 'stryker.config.json'),
		JSON.stringify({ mutate: ['src/**/*.ts'], thresholds: { break: 85 } })
	);
	await mkdir(join(dir, 'src'));
	await writeFile(join(dir, 'src/a.ts'), 'export const a = 1;\n');
	await mkdir(join(dir, 'bin'));
	await writeFile(
		join(dir, 'bin/pnpm'),
		'#!/usr/bin/env bash\necho "pnpm $*"\ncat "$4" > stryker-config-used.json\n'
	);
	await chmod(join(dir, 'bin/pnpm'), 0o755);
	await git('add', '.');
	await git('commit', '--quiet', '-m', 'base');
	await git('switch', '--quiet', '-c', 'change');
});

afterEach(async () => {
	await rm(dir, { recursive: true, force: true });
});

describe('mutate-changed.sh', () => {
	it('skips Stryker when no line to mutate changed', async () => {
		const output = await mutateChanged();

		expect(output).toContain('No changed line to mutate. Skipping Stryker.');
		expect(output).not.toContain('pnpm exec stryker');
	});

	it('runs Stryker on the changed lines only, with no break threshold', async () => {
		await writeFile(join(dir, 'src/a.ts'), 'export const a = 1;\nexport const b = 2;\n');
		await git('commit', '--quiet', '-am', 'change');

		const output = await mutateChanged();

		expect(output).toMatch(/pnpm exec stryker run \S+ --mutate src\/a\.ts:2-2/);
		const config = JSON.parse(await readFile(join(dir, 'stryker-config-used.json'), 'utf8')) as {
			thresholds: { break: number | null };
		};
		expect(config.thresholds.break).toBeNull();
	});
});
