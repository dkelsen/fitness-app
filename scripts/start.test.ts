import { execFile } from 'node:child_process';
import { cp, mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

// Runs the container's entry script (scripts/start.js) against an empty PGlite
// database, served over the Postgres protocol. The script runs in a copy of the
// runtime image's layout, where build/index.js is a stub that only says it started.

const root = resolve(import.meta.dirname, '..');
const run = promisify(execFile);

let app: string;
let pg: PGlite;
let server: PGLiteSocketServer;

beforeEach(async () => {
	app = await mkdtemp(join(tmpdir(), 'fitally-start-'));
	await mkdir(join(app, 'build'));
	await writeFile(join(app, 'build/index.js'), "console.log('server started');\n");
	await cp(join(root, 'scripts/start.js'), join(app, 'scripts/start.js'));
	await cp(join(root, 'drizzle'), join(app, 'drizzle'), { recursive: true });
	await writeFile(join(app, 'package.json'), '{ "type": "module" }\n');
	await symlink(join(root, 'node_modules'), join(app, 'node_modules'), 'dir');

	pg = await PGlite.create();
	server = new PGLiteSocketServer({ db: pg, port: 0 });
	await server.start();
});

afterEach(async () => {
	await server.stop();
	await pg.close();
	await rm(app, { recursive: true, force: true });
});

function start() {
	const env = {
		...process.env,
		DATABASE_URL: `postgres://postgres@${server.getServerConn()}/postgres`
	};
	return run('node', [join(app, 'scripts/start.js')], { env });
}

describe('container start', () => {
	it('applies the migrations, then starts the server', async () => {
		const { stdout } = await start();

		expect(stdout).toMatch(/migrations applied[\s\S]*server started/);
		const applied = await pg.query('select hash from drizzle.__drizzle_migrations');
		expect(applied.rows.length).toBeGreaterThan(0);
	});

	it('exits with an error and never starts the server when a migration fails', async () => {
		await writeFile(join(app, 'drizzle/0000_init.sql'), 'select * from no_such_table;\n');

		const failure = await start().then(
			() => expect.unreachable('start.js should exit with an error'),
			(error: { code: number; stdout: string; stderr: string }) => error
		);

		expect(failure.code).not.toBe(0);
		expect(failure.stderr).toContain('migration failed');
		expect(failure.stdout).not.toContain('server started');
	});
});
