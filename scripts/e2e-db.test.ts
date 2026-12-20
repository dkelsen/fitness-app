import { execFile, spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { sandbox, type Sandbox } from './test-sandbox';

const root = resolve(import.meta.dirname, '..');
const run = promisify(execFile);
const script = join(root, 'scripts/e2e-db.ts');

let box: Sandbox;

beforeEach(async () => {
	box = await sandbox('fitally-e2e-db-');
	await box.fake(
		'docker',
		`echo "docker $*" >> "${box.dir}/calls"
case "$1" in
  info) [ -f "${box.responses}/info-fails" ] && exit 1; exit 0;;
  ps) [ -f "${box.responses}/ps" ] && cat "${box.responses}/ps"; exit 0;;
  run) echo c0ffee;;
  port) echo 127.0.0.1:55432;;
  exec)
    tries=$(cat "${box.dir}/tries" 2>/dev/null || echo 0); echo $((tries + 1)) > "${box.dir}/tries"
    [ -f "${box.responses}/ready-after" ] && [ "$tries" -lt "$(cat "${box.responses}/ready-after")" ] && exit 2
    exit 0;;
esac
exit 0`
	);
});

afterEach(async () => {
	await box.remove();
});

const env = () => ({ PATH: `${box.bin}:/usr/bin:/bin` });

function app(code: string) {
	return [process.execPath, '-e', code];
}

const logApp = `require('fs').appendFileSync(process.env.CALLS_DIR + '/calls', 'app ' + process.env.DATABASE_URL + '\\n')`;

function e2eDb(child: string[], overrides: Record<string, string> = {}) {
	return run(process.execPath, [script, ...child], {
		env: { ...env(), CALLS_DIR: box.dir, ...overrides }
	});
}

function failure(promise: Promise<unknown>) {
	return promise.then(
		() => expect.unreachable('e2e-db.ts should exit with an error'),
		(error: { code: number; stdout: string; stderr: string }) => error
	);
}

describe('e2e database', () => {
	it('runs the app against a Postgres 18 container, then removes the container', async () => {
		await e2eDb(app(logApp));

		const calls = await box.calls();
		expect(calls.find((call) => call.startsWith('docker run'))).toContain('postgres:18-alpine');
		expect(calls).toContain('app postgres://postgres@127.0.0.1:55432/postgres');
		expect(calls.at(-1)).toBe('docker rm -f c0ffee');
	});

	it("exits with the app's exit code and still removes the container", async () => {
		const error = await failure(e2eDb(app('process.exit(3)')));

		expect(error.code).toBe(3);
		expect(await box.calls()).toContain('docker rm -f c0ffee');
	});

	it('starts the app only when Postgres accepts connections', async () => {
		await box.respond('ready-after', '2');

		await e2eDb(app(logApp));

		const calls = await box.calls();
		const checks = calls.filter((call) => call.startsWith('docker exec'));
		expect(checks).toHaveLength(3);
		expect(calls.indexOf(checks[2])).toBeLessThan(calls.findIndex((c) => c.startsWith('app')));
	});

	it('stops with a clear message when the Docker daemon is not running', async () => {
		await box.respond('info-fails', '');

		const error = await failure(e2eDb(app(logApp)));

		expect(error.code).toBe(1);
		expect(error.stderr).toContain('E2E needs Docker. Start Docker and run again.');
		expect((await box.calls()).some((call) => call.startsWith('app'))).toBe(false);
	});

	it('stops with a clear message when Docker is not installed', async () => {
		const noDocker = join(box.dir, 'no-docker');
		await mkdir(noDocker);

		const error = await failure(e2eDb(app(logApp), { PATH: noDocker }));

		expect(error.code).toBe(1);
		expect(error.stderr).toContain('E2E needs Docker. Start Docker and run again.');
	});

	it('removes containers of ended E2E runs and keeps those of running ones', async () => {
		const ended = 2 ** 22 + 12345;
		await box.respond('ps', `old1 ${ended}\nlive1 ${process.pid}\n`);

		await e2eDb(app(logApp));

		const calls = await box.calls();
		expect(calls).toContain('docker rm -f old1');
		expect(calls.some((call) => call.includes('live1') && call.startsWith('docker rm'))).toBe(
			false
		);
	});

	it('stops the app and removes the container on SIGTERM', async () => {
		const child = spawn(
			process.execPath,
			[script, ...app(`${logApp}; setInterval(() => {}, 1000)`)],
			{
				env: { ...env(), CALLS_DIR: box.dir }
			}
		);
		const exited = new Promise<number | null>((done) => child.on('exit', (code) => done(code)));
		while (!(await box.calls()).some((call) => call.startsWith('app'))) await sleep(20);

		child.kill('SIGTERM');

		expect(await exited).not.toBe(0);
		expect((await box.calls()).at(-1)).toBe('docker rm -f c0ffee');
	});

	it('removes the container on SIGTERM while the app is still shutting down', async () => {
		const slowApp = `${logApp}; process.on('SIGTERM', () => {}); setTimeout(() => {}, 3000)`;
		const child = spawn(process.execPath, [script, ...app(slowApp)], {
			env: { ...env(), CALLS_DIR: box.dir }
		});
		while (!(await box.calls()).some((call) => call.startsWith('app'))) await sleep(20);

		child.kill('SIGTERM');
		await sleep(1000);
		const calls = await box.calls();
		child.kill('SIGKILL');

		expect(calls).toContain('docker rm -f c0ffee');
	});
});
