import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

// Runs scripts/agent-commit-guard.sh the way Claude Code's PreToolUse hook does:
// the tool call as JSON on stdin. The guard answers "ask" when a git commit would
// include a decision or agent-instruction file, and stays silent otherwise.

const script = resolve(import.meta.dirname, 'agent-commit-guard.sh');
const run = promisify(execFile);

let dir: string;

async function git(...args: string[]) {
	await run('git', args, { cwd: dir });
}

async function guard(command: string) {
	const child = execFile('bash', [script], { cwd: dir });
	const done = new Promise<{ code: number; stdout: string }>((done) => {
		let stdout = '';
		child.stdout?.on('data', (chunk) => (stdout += chunk));
		child.on('close', (code) => done({ code: code ?? -1, stdout }));
	});
	child.stdin?.end(JSON.stringify({ tool_name: 'Bash', tool_input: { command }, cwd: dir }));
	const { code, stdout } = await done;
	type Output = {
		hookSpecificOutput: { permissionDecision: string; permissionDecisionReason: string };
	};
	const decision = stdout.trim() ? (JSON.parse(stdout) as Output).hookSpecificOutput : undefined;
	return { code, decision };
}

beforeEach(async () => {
	dir = await mkdtemp(join(tmpdir(), 'fitally-commit-guard-'));
	await git('init', '--quiet', '--initial-branch=main');
	await git('config', 'user.email', 'test@example.com');
	await git('config', 'user.name', 'Test');
	await mkdir(join(dir, 'src'));
	await writeFile(join(dir, 'src/app.ts'), 'export {};\n');
	await writeFile(join(dir, 'GLOSSARY.md'), '# Glossary\n');
	await git('add', '.');
	await git('commit', '--quiet', '-m', 'base');
});

afterEach(async () => {
	await rm(dir, { recursive: true, force: true });
});

describe('agent-commit-guard.sh', () => {
	it('lets a commit of code through', async () => {
		await writeFile(join(dir, 'src/app.ts'), 'export const a = 1;\n');
		await git('add', 'src/app.ts');
		const result = await guard('git commit -m "feat: a"');
		expect(result.code).toBe(0);
		expect(result.decision).toBeUndefined();
	});

	it('asks when GLOSSARY.md is staged', async () => {
		await writeFile(join(dir, 'GLOSSARY.md'), '# Glossary\n\n**Owner**: me\n');
		await git('add', 'GLOSSARY.md');
		const result = await guard('git commit -q -m "docs(glossary): add Owner"');
		expect(result.decision?.permissionDecision).toBe('ask');
		expect(result.decision?.permissionDecisionReason).toContain('GLOSSARY.md');
	});

	it('asks when the same command stages the glossary and commits', async () => {
		await writeFile(join(dir, 'GLOSSARY.md'), '# Glossary\n\n**Owner**: me\n');
		const result = await guard('git add GLOSSARY.md && git commit -m "docs: x" && git push');
		expect(result.decision?.permissionDecision).toBe('ask');
	});

	it('asks when the command stages everything and a skill changed', async () => {
		await mkdir(join(dir, '.agents/skills/pr'), { recursive: true });
		await writeFile(join(dir, '.agents/skills/pr/SKILL.md'), '# PR\n');
		const result = await guard('git add -A && git commit -m "chore: all"');
		expect(result.decision?.permissionDecision).toBe('ask');
		expect(result.decision?.permissionDecisionReason).toContain('.agents/skills/pr/SKILL.md');
	});

	it('asks for commit -a when AGENTS.md changed', async () => {
		await writeFile(join(dir, 'AGENTS.md'), '# A\n');
		await git('add', 'AGENTS.md');
		await git('commit', '--quiet', '-m', 'add agents');
		await writeFile(join(dir, 'AGENTS.md'), '# A\n\nmore\n');
		const result = await guard('git -C . commit -am "docs: agents"');
		expect(result.decision?.permissionDecision).toBe('ask');
	});

	it('lets a narrow commit through while an unstaged glossary edit waits', async () => {
		await writeFile(join(dir, 'GLOSSARY.md'), '# Glossary\n\ndraft\n');
		await writeFile(join(dir, 'src/app.ts'), 'export const a = 1;\n');
		const result = await guard('git add src/app.ts && git commit -m "feat: a"');
		expect(result.decision).toBeUndefined();
	});

	it('ignores commands that are not a commit', async () => {
		await writeFile(join(dir, 'GLOSSARY.md'), '# Glossary\n\ndraft\n');
		await git('add', 'GLOSSARY.md');
		for (const command of ['git diff --cached', 'git log --grep commit', 'cat GLOSSARY.md']) {
			expect((await guard(command)).decision).toBeUndefined();
		}
	});
});
