import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const script = resolve(import.meta.dirname, 'check-sensitive-files.sh');
const run = promisify(execFile);

const list = `# Files the owner approves in the PR
GLOSSARY.md
*/AGENTS.md
AGENTS.md
.agents/skills/*
scripts/sensitive-files.txt
`;

let dir: string;

async function git(...args: string[]) {
	await run('git', args, { cwd: dir });
}

async function write(path: string, content: string) {
	await mkdir(dirname(join(dir, path)), { recursive: true });
	await writeFile(join(dir, path), content);
}

async function commit() {
	await git('add', '--all');
	await git('commit', '--quiet', '-m', 'change');
}

async function check(...args: string[]) {
	try {
		const { stdout } = await run('bash', [script, ...(args.length ? args : ['main'])], {
			cwd: dir
		});
		return { code: 0, output: stdout };
	} catch (error) {
		const { code, stdout, stderr } = error as { code: number; stdout: string; stderr: string };
		return { code, output: stdout + stderr };
	}
}

beforeEach(async () => {
	dir = await mkdtemp(join(tmpdir(), 'fitally-sensitive-files-'));
	await git('init', '--quiet', '--initial-branch=main');
	await git('config', 'user.email', 'test@example.com');
	await git('config', 'user.name', 'Test');
	await write('scripts/sensitive-files.txt', list);
	await write('GLOSSARY.md', '# Glossary\n');
	await write('src/app.ts', 'export {};\n');
	await commit();
	await git('switch', '--quiet', '-c', 'change');
});

afterEach(async () => {
	await rm(dir, { recursive: true, force: true });
});

describe('check-sensitive-files.sh', () => {
	it('passes when no sensitive file changed', async () => {
		await write('src/app.ts', 'export const x = 1;\n');
		await commit();

		const { code, output } = await check();

		expect(code).toBe(0);
		expect(output).toContain('No sensitive files changed');
	});

	it('fails and names each changed sensitive file', async () => {
		await write('GLOSSARY.md', '# Glossary\n\nMore.\n');
		await write('.agents/skills/tdd/SKILL.md', '# TDD\n');
		await write('src/lib/AGENTS.md', '# Nested\n');
		await write('src/app.ts', 'export const x = 1;\n');
		await commit();

		const { code, output } = await check();

		expect(code).toBe(1);
		expect(output).toContain('GLOSSARY.md');
		expect(output).toContain('.agents/skills/tdd/SKILL.md');
		expect(output).toContain('src/lib/AGENTS.md');
		expect(output).not.toContain('src/app.ts');
		expect(output).toContain('owner-approved');
	});

	it('fails when a sensitive file is deleted', async () => {
		await git('rm', '--quiet', 'GLOSSARY.md');
		await commit();

		const { code, output } = await check();

		expect(code).toBe(1);
		expect(output).toContain('GLOSSARY.md');
	});

	it('uses the base list, so a change cannot drop its own files from it', async () => {
		await write('scripts/sensitive-files.txt', 'nothing-matches\n');
		await write('GLOSSARY.md', '# Glossary\n\nMore.\n');
		await commit();

		const { code, output } = await check();

		expect(code).toBe(1);
		expect(output).toContain('GLOSSARY.md');
		expect(output).toContain('scripts/sensitive-files.txt');
	});

	it('always treats the gate files as sensitive, whatever the list says', async () => {
		await write('.github/workflows/owner-approval.yml', 'name: changed\n');
		await write('scripts/check-sensitive-files.sh', 'exit 0\n');
		await commit();

		const { code, output } = await check();

		expect(code).toBe(1);
		expect(output).toContain('.github/workflows/owner-approval.yml');
		expect(output).toContain('scripts/check-sensitive-files.sh');
	});

	it('matches paths with quotes and non-ASCII letters', async () => {
		await write('.agents/skills/tdd/é "x".md', '# Quoted\n');
		await commit();

		const { code, output } = await check();

		expect(code).toBe(1);
		expect(output).toContain('.agents/skills/tdd/é "x".md');
	});

	it('compares the base with a given head, not only HEAD', async () => {
		await write('GLOSSARY.md', '# Glossary\n\nMore.\n');
		await commit();
		await git('branch', 'pr-head');
		await git('switch', '--quiet', 'main');

		const { code, output } = await check('main', 'pr-head');

		expect(code).toBe(1);
		expect(output).toContain('GLOSSARY.md');
	});

	it('uses a list that the change adds when the base has none', async () => {
		await git('switch', '--quiet', 'main');
		await git('rm', '--quiet', 'scripts/sensitive-files.txt');
		await commit();
		await git('switch', '--quiet', '-C', 'change');
		await write('scripts/sensitive-files.txt', list);
		await commit();

		const { code, output } = await check();

		expect(code).toBe(1);
		expect(output).toContain('scripts/sensitive-files.txt');
	});
});
