import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const script = resolve(import.meta.dirname, 'check-repo-rules.sh');
const run = promisify(execFile);
const skill = '.agents/skills/material-behaviour';

let dir: string;

async function write(path: string, text: string) {
	await mkdir(join(dir, path, '..'), { recursive: true });
	await writeFile(join(dir, path), text);
}

async function check() {
	try {
		await run('bash', [script], { cwd: dir });
		return { code: 0, output: '' };
	} catch (error) {
		const { code, stderr } = error as { code: number; stderr: string };
		return { code, output: stderr };
	}
}

beforeEach(async () => {
	dir = await mkdtemp(join(tmpdir(), 'fitally-repo-rules-'));
	await write(`${skill}/SKILL.md`, 'When a sheet opens, focus moves into it.\n');
	await write('package.json', JSON.stringify({ name: 'app' }));
});

afterEach(async () => {
	await rm(dir, { recursive: true, force: true });
});

describe('check-repo-rules.sh', () => {
	it('passes with a generic skill, no patches and an empty patches folder', async () => {
		await mkdir(join(dir, 'patches'));

		const { code } = await check();

		expect(code).toBe(0);
	});

	it.each(['FitAlly', 'App rule'])('fails when the skill holds "%s"', async (word) => {
		await write(`${skill}/sliders.md`, `Rare in the app.\n${word} here.\n`);

		const { code, output } = await check();

		expect(code).toBe(1);
		expect(output).toContain(`${skill}/sliders.md:2:${word} here.`);
	});

	it('fails when patches/ holds a file', async () => {
		await write('patches/vite.patch', 'diff\n');

		const { code, output } = await check();

		expect(code).toBe(1);
		expect(output).toContain('patches/ holds a dependency patch');
	});

	it('fails when package.json sets pnpm patchedDependencies', async () => {
		await write(
			'package.json',
			JSON.stringify({ pnpm: { patchedDependencies: { vite: 'patches/vite.patch' } } })
		);

		const { code, output } = await check();

		expect(code).toBe(1);
		expect(output).toContain('pnpm patchedDependencies is set');
	});

	it('fails when pnpm-workspace.yaml sets patchedDependencies', async () => {
		await write('pnpm-workspace.yaml', 'patchedDependencies:\n  vite: patches/vite.patch\n');

		const { code, output } = await check();

		expect(code).toBe(1);
		expect(output).toContain('pnpm patchedDependencies is set');
	});
});
