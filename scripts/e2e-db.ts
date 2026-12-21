import { spawn, spawnSync } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

const image = 'postgres:18-alpine';
const label = 'fitally-e2e';
const readyTimeoutMs = 60_000;

function docker(...args: string[]) {
	const result = spawnSync('docker', args, { encoding: 'utf8' });
	return { ok: result.status === 0, out: (result.stdout ?? '').trim() };
}

function fail(message: string): never {
	console.error(message);
	process.exit(1);
}

function isRunning(pid: number) {
	try {
		process.kill(pid, 0);
		return true;
	} catch (error) {
		return (error as NodeJS.ErrnoException).code !== 'ESRCH';
	}
}

function removeContainersOfEndedRuns() {
	const listed = docker(
		'ps',
		'-a',
		'--filter',
		`label=${label}`,
		'--format',
		`{{.ID}} {{.Label "${label}"}}`
	);
	for (const line of listed.out.split('\n').filter(Boolean)) {
		const [id, pid] = line.split(' ');
		if (!isRunning(Number(pid))) docker('rm', '-f', id);
	}
}

const [command, ...args] = process.argv.slice(2);
if (!command) fail('usage: node scripts/e2e-db.ts <command> [args...]');
if (!docker('info').ok) fail('E2E needs Docker. Start Docker and run again.');

removeContainersOfEndedRuns();

const started = docker(
	'run',
	'--rm',
	'-d',
	'--label',
	`${label}=${process.pid}`,
	'-p',
	'127.0.0.1::5432',
	'--tmpfs',
	'/var/lib/postgresql',
	'-e',
	'POSTGRES_HOST_AUTH_METHOD=trust',
	image,
	'-c',
	'fsync=off',
	'-c',
	'synchronous_commit=off',
	'-c',
	'full_page_writes=off'
);
if (!started.ok) fail(`could not start the e2e database (${image})`);
const container = started.out;

let removed = false;
function removeContainer() {
	if (removed) return;
	removed = true;
	docker('rm', '-f', container);
}
process.on('exit', removeContainer);

function onStopSignal(then: (signal: NodeJS.Signals) => void) {
	for (const signal of ['SIGINT', 'SIGTERM'] as const) {
		process.removeAllListeners(signal);
		process.on(signal, () => {
			removeContainer();
			then(signal);
		});
	}
}
onStopSignal(() => process.exit(1));

const address = docker('port', container, '5432/tcp').out.split('\n')[0];
const deadline = Date.now() + readyTimeoutMs;
while (!docker('exec', container, 'pg_isready', '-q', '-h', '127.0.0.1', '-U', 'postgres').ok) {
	if (Date.now() > deadline) fail('the e2e database did not accept connections in time');
	await sleep(200);
}

const app = spawn(command, args, {
	stdio: 'inherit',
	env: { ...process.env, DATABASE_URL: `postgres://postgres@${address}/postgres` }
});
app.on('error', (error) => fail(`could not start ${command}: ${error.message}`));
app.on('exit', (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
onStopSignal((signal) => app.kill(signal));
