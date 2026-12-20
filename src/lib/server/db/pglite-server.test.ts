import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import postgres from 'postgres';
import { afterAll, beforeAll, expect, it } from 'vitest';

let db: PGlite;
let server: PGLiteSocketServer;
let sql: postgres.Sql;

beforeAll(async () => {
	db = await PGlite.create();
	server = new PGLiteSocketServer({ db, port: 0, host: '127.0.0.1', maxConnections: 10 });
	await server.start();
	const { port } = new URL(`postgres://${server.getServerConn()}`);
	sql = postgres({ host: '127.0.0.1', port: Number(port), max: 10, onnotice: () => {} });
});

afterAll(async () => {
	await sql?.end();
	await server?.stop();
	await db?.close();
});

it('answers queries that arrive on several connections at once', async () => {
	const rows = (query: Promise<postgres.Row[]>) =>
		query.then(
			(result) => result.map((row) => Object.values(row) as number[]),
			(error: Error) => error.message
		);
	const queries = Array.from({ length: 40 }, (_, i) =>
		i % 2 === 0 ? rows(sql`select ${i}::int`) : rows(sql`select ${i}::int, ${i + 1}::int as b`)
	);

	const answers = await Promise.all(queries);

	expect(answers).toEqual(
		Array.from({ length: 40 }, (_, i) => (i % 2 === 0 ? [[i]] : [[i, i + 1]]))
	);
});
