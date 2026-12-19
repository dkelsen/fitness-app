import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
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
	return { ...process.env, CLAUDE_PROJECT_DIR: dir };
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

	it('passes outside a git repository', async () => {
		const plain = await mkdtemp(join(tmpdir(), 'fitally-design-review-plain-'));
		try {
			const child = execFile('bash', [script], {
				cwd: plain,
				env: { ...process.env, CLAUDE_PROJECT_DIR: plain }
			});
			const closed = new Promise<number>((done) => child.on('close', (code) => done(code ?? -1)));
			child.stdin?.end('{}');
			expect(await closed).toBe(0);
		} finally {
			await rm(plain, { recursive: true, force: true });
		}
	});
});
