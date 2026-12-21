import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, test } from '@playwright/test';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import { migrationsFolder } from '../src/lib/server/db/index.js';
import { OWNER_EMAIL } from './fake-google/browser.js';
import { signInOverHttp } from './fake-google/server.js';
import { VERSION_BUILDS } from './global-setup.js';
import { freePort, serve } from './serve.js';

const PROXY_SUPPORT = [24, 5];

function serverNodeHonoursEnvProxy() {
	const version = execFileSync('node', ['-p', 'process.versions.node']).toString().trim();
	const [major, minor] = version.split('.').map(Number);
	return major > PROXY_SUPPORT[0] || (major === PROXY_SUPPORT[0] && minor >= PROXY_SUPPORT[1]);
}

async function migratedDatabase() {
	const url = process.env.DATABASE_URL;
	if (!url) throw new Error('DATABASE_URL is not set. Run the tests with pnpm test:e2e.');
	const sql = postgres(url, { max: 1, onnotice: () => {} });
	try {
		await migrate(drizzle(sql), { migrationsFolder });
	} finally {
		await sql.end();
	}
	return url;
}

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
	expect(serverNodeHonoursEnvProxy(), 'Node 24.5 or later keeps the request off the internet').toBe(
		true
	);
	const fakeGoogle = await recorder();
	const internet = await recorder();
	const databaseUrl = await migratedDatabase();
	const port = await freePort();
	const origin = `http://localhost:${port}`;
	const stop = await serve(VERSION_BUILDS.next, port, {
		DATABASE_URL: databaseUrl,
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
		let googleSignIn = '';
		const callback = await signInOverHttp(
			async (request) => {
				const response = await fetch(request);
				if (request.url.endsWith('/sign-in/social')) {
					googleSignIn = ((await response.clone().json()) as { url: string }).url;
				}
				return response;
			},
			origin,
			{ email: OWNER_EMAIL }
		);

		expect(new URL(googleSignIn).host).toBe('accounts.google.com');
		expect(callback.status).toBe(302);
		expect(callback.headers.get('location')).toBe('/settings?error=invalid_code');
		expect(callback.headers.getSetCookie().join()).not.toContain('session_token');
		expect(fakeGoogle.seen).toEqual([]);
		expect(internet.seen).toContain('CONNECT oauth2.googleapis.com:443');
	} finally {
		await stop();
		await fakeGoogle.close();
		await internet.close();
	}
});
