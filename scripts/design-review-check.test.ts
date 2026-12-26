import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readdir, rm, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const script = resolve(import.meta.dirname, 'design-review-check.sh');
const run = promisify(execFile);

let dir: string;

async function git(...args: string[]) {
	await run('git', args, { cwd: dir });
}

function env() {
	return { ...process.env, AGENT_PROJECT_DIR: dir };
}

async function stop(input: object = { hook_event_name: 'Stop', stop_hook_active: false }) {
	const child = execFile('bash', [script], { cwd: dir, env: env() });
	const done = new Promise<{ code: number; stderr: string }>((done) => {
		let stderr = '';
		child.stderr?.on('data', (chunk) => (stderr += chunk));
		child.on('close', (code) => done({ code: code ?? -1, stderr }));
	});
	child.stdin?.end(JSON.stringify(input));
	return done;
}

async function start(session_id: string, source = 'startup') {
	const child = execFile('bash', [script, '--session-start'], { cwd: dir, env: env() });
	const closed = new Promise<number>((done) => child.on('close', (code) => done(code ?? -1)));
	child.stdin?.end(JSON.stringify({ hook_event_name: 'SessionStart', session_id, source }));
	return closed;
}

async function stopIn(session_id: string) {
	return stop({ hook_event_name: 'Stop', stop_hook_active: false, session_id });
}

async function mark() {
	await run('bash', [script, '--mark'], { cwd: dir, env: env() });
}

beforeEach(async () => {
	dir = await mkdtemp(join(tmpdir(), 'fitally-design-review-'));
	await git('init', '--quiet', '--initial-branch=main');
	await git('config', 'user.email', 'test@example.com');
	await git('config', 'user.name', 'Test');
	await mkdir(join(dir, 'src/routes'), { recursive: true });
	await writeFile(join(dir, 'src/routes/+page.svelte'), '<h1>Home</h1>\n');
	await writeFile(join(dir, 'src/app.css'), 'body {}\n');
	await writeFile(join(dir, 'src/app.ts'), 'export {};\n');
	await git('add', '.');
	await git('commit', '--quiet', '-m', 'base');
	await git('switch', '--quiet', '-c', 'change');
});

afterEach(async () => {
	await rm(dir, { recursive: true, force: true });
});

describe('design-review-check.sh', () => {
	it('passes when no UI file changed', async () => {
		const result = await stop();

		expect(result.code).toBe(0);
		expect(result.stderr).toBe('');
	});

	it('blocks when a UI file changed and no review was marked', async () => {
		await writeFile(join(dir, 'src/routes/+page.svelte'), '<h1>Today</h1>\n');

		const result = await stop();

		expect(result.code).toBe(2);
		expect(result.stderr).toContain('design-review');
	});

	it('blocks when a committed UI change on the branch was not reviewed', async () => {
		await writeFile(join(dir, 'src/app.css'), 'body { margin: 0; }\n');
		await git('commit', '--quiet', '-am', 'style');

		expect((await stop()).code).toBe(2);
	});

	it('passes after --mark, and blocks again after a further UI edit', async () => {
		await writeFile(join(dir, 'src/routes/+page.svelte'), '<h1>Today</h1>\n');
		await mark();

		expect((await stop()).code).toBe(0);

		await writeFile(join(dir, 'src/app.css'), 'body { margin: 0; }\n');

		expect((await stop()).code).toBe(2);
	});

	it('passes when the stop hook is already active', async () => {
		await writeFile(join(dir, 'src/routes/+page.svelte'), '<h1>Today</h1>\n');

		const result = await stop({ hook_event_name: 'Stop', stop_hook_active: true });

		expect(result.code).toBe(0);
	});

	it('passes when only a non-UI file changed', async () => {
		await writeFile(join(dir, 'src/app.ts'), 'export const a = 1;\n');

		expect((await stop()).code).toBe(0);
	});

	it('blocks when a new untracked Svelte file exists', async () => {
		await writeFile(join(dir, 'src/routes/Card.svelte'), '<div>Card</div>\n');

		expect((await stop()).code).toBe(2);
	});

	it('checks the project in AGENT_PROJECT_DIR when it runs in another folder', async () => {
		await writeFile(join(dir, 'src/app.css'), 'body { margin: 0; }\n');

		const child = execFile('bash', [script], { cwd: tmpdir(), env: env() });
		const closed = new Promise<number>((done) => child.on('close', (code) => done(code ?? -1)));
		child.stdin?.end('{}');

		expect(await closed).toBe(2);
	});

	it('passes outside a git repository', async () => {
		const plain = await mkdtemp(join(tmpdir(), 'fitally-design-review-plain-'));
		try {
			const child = execFile('bash', [script], {
				cwd: plain,
				env: { ...process.env, AGENT_PROJECT_DIR: plain }
			});
			const closed = new Promise<number>((done) => child.on('close', (code) => done(code ?? -1)));
			child.stdin?.end('{}');
			expect(await closed).toBe(0);
		} finally {
			await rm(plain, { recursive: true, force: true });
		}
	});

	describe('with a session-start record', () => {
		it('passes when the session changed no UI, even if the branch has an unreviewed UI change', async () => {
			await writeFile(join(dir, 'src/app.css'), 'body { margin: 0; }\n');
			await git('commit', '--quiet', '-am', 'style');
			expect(await start('s1')).toBe(0);

			await writeFile(join(dir, 'src/app.ts'), 'export const a = 1;\n');

			expect((await stopIn('s1')).code).toBe(0);
		});

		it('blocks when the session changed the UI', async () => {
			await start('s1');

			await writeFile(join(dir, 'src/routes/+page.svelte'), '<h1>Today</h1>\n');

			expect((await stopIn('s1')).code).toBe(2);
		});

		it('passes after --mark', async () => {
			await start('s1');
			await writeFile(join(dir, 'src/routes/+page.svelte'), '<h1>Today</h1>\n');
			await mark();

			expect((await stopIn('s1')).code).toBe(0);
		});

		it('keeps the session-start record when the session resumes or compacts', async () => {
			await start('s1');
			await writeFile(join(dir, 'src/routes/+page.svelte'), '<h1>Today</h1>\n');

			await start('s1', 'resume');
			await start('s1', 'compact');

			expect((await stopIn('s1')).code).toBe(2);
		});

		it('falls back to the branch check after the session switches to another branch', async () => {
			await start('s1');
			await git('switch', '--quiet', 'main');
			await git('switch', '--quiet', '-c', 'other');
			await writeFile(join(dir, 'src/app.css'), 'body { margin: 0; }\n');
			await git('commit', '--quiet', '-am', 'style');

			expect((await stopIn('s1')).code).toBe(2);
		});

		it('removes session-start records older than 7 days', async () => {
			await start('old');
			const gitDir = join(dir, '.git');
			const old = (await readdir(gitDir)).filter((name) => name.includes('old'));
			expect(old).toHaveLength(1);
			const weekAgo = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);
			await utimes(join(gitDir, old[0]), weekAgo, weekAgo);

			await start('new');

			expect((await readdir(gitDir)).filter((name) => name.includes('old'))).toHaveLength(0);
		});
	});

	it('keeps a review mark per branch', async () => {
		await writeFile(join(dir, 'src/routes/+page.svelte'), '<h1>Today</h1>\n');
		await git('commit', '--quiet', '-am', 'today');
		await mark();
		await git('switch', '--quiet', 'main');
		await git('switch', '--quiet', '-c', 'other');
		await writeFile(join(dir, 'src/app.css'), 'body { margin: 0; }\n');
		await git('commit', '--quiet', '-am', 'style');
		await mark();

		await git('switch', '--quiet', 'change');

		expect((await stop()).code).toBe(0);
	});

	it('removes the review mark of a deleted branch at session start', async () => {
		await git('switch', '--quiet', '-c', 'feature/gone');
		await mark();
		const marks = async () =>
			(await readdir(join(dir, '.git'))).filter((name) => name.includes('feature-gone'));
		expect(await marks()).toHaveLength(1);
		await git('switch', '--quiet', 'change');
		await git('branch', '--quiet', '-D', 'feature/gone');

		await start('s1');

		expect(await marks()).toHaveLength(0);
	});
});
