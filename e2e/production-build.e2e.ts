import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { expect, test } from '@playwright/test';
import { createMigratedDb } from '../src/lib/server/db/pglite.js';
import { OWNER_EMAIL } from './fake-google/browser.js';
import { signInOverHttp } from './fake-google/server.js';
import { VERSION_BUILDS } from './global-setup.js';
import { freePort, serve } from './serve.js';

async function recorder() {
	const seen: string[] = [];
	const server = createServer((req, res) => {
		seen.push(`${req.method} ${req.url}`);
		res.writeHead(404).end();
	});
	server.on('connect', (req, socket) => {
		seen.push(`CONNECT ${req.url}`);
		socket.end('HTTP/1.1 403 Forbidden\r\n\r\n');
	});
	await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
	const { port } = server.address() as AddressInfo;
	return {
		url: `http://127.0.0.1:${port}`,
		seen,
		close: () => new Promise<void>((resolve) => server.close(() => resolve()))
	};
}

test('a production build sends the Google token request to Google, even with GOOGLE_FAKE_URL set', async () => {
	const fakeGoogle = await recorder();
	const internet = await recorder();
	const testDb = await createMigratedDb();
	const pg = new PGLiteSocketServer({ db: testDb.client, port: 0 });
	await pg.start();
	const port = await freePort();
	const origin = `http://localhost:${port}`;
	const stop = await serve(VERSION_BUILDS.next, port, {
		DATABASE_URL: `postgres://postgres@${pg.getServerConn()}/postgres`,
		PGMAX: '1',
		ORIGIN: origin,
		GOOGLE_FAKE_URL: fakeGoogle.url,
		GOOGLE_CLIENT_ID: 'test-client-id',
		GOOGLE_CLIENT_SECRET: 'test-client-secret',
		BETTER_AUTH_SECRET: 'e2e-secret-that-is-at-least-32-characters-long',
		ALLOWED_EMAIL: OWNER_EMAIL,
		NODE_USE_ENV_PROXY: '1',
		HTTPS_PROXY: internet.url,
		HTTP_PROXY: internet.url,
		NO_PROXY: 'localhost,127.0.0.1'
	});
	try {
		await signInOverHttp(fetch, origin, { email: OWNER_EMAIL });

		expect(fakeGoogle.seen).toEqual([]);
		expect(internet.seen).toContain('CONNECT oauth2.googleapis.com:443');
	} finally {
		await pg.stop();
		await stop();
		await testDb.close();
		await fakeGoogle.close();
		await internet.close();
	}
});
