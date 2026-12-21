import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { sql } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createPostgresDb } from './index.js';

const EVENT_THAT_ADAPTER_NODE_EMITS_ON_SHUTDOWN = 'sveltekit:shutdown';

let pg: PGlite;
let server: PGLiteSocketServer;
let url: string;

beforeEach(async () => {
	pg = await PGlite.create();
	server = new PGLiteSocketServer({ db: pg, port: 0 });
	await server.start();
	url = `postgres://postgres@${server.getServerConn()}/postgres`;
});

afterEach(async () => {
	await server.stop();
	await pg.close();
});

describe('the Postgres database', () => {
	it('closes its connections when the server shuts down, so the process can exit', async () => {
		const { db } = createPostgresDb(url);
		await db.execute(sql`select 1`);

		process.emit(EVENT_THAT_ADAPTER_NODE_EMITS_ON_SHUTDOWN as never);

		await expect
			.poll(() =>
				db.execute(sql`select 1`).then(
					() => 'open',
					(error: Error) => String(error.cause)
				)
			)
			.toMatch(/CONNECTION_ENDED/);
	});
});
