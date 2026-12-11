// A production build must talk to the real Google, whatever the environment says.
// Only the end-to-end build (E2E_BUILD=1, see vite.config.ts) can use the fake Google.
// These tests run as a production build: vitest sets no E2E_BUILD.
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import {
	signInOverHttp,
	startFakeGoogle,
	type FakeGoogle
} from '../../../../e2e/fake-google/server.js';
import { createTestDb, type TestDb } from '../db/pglite.js';

const ORIGIN = 'http://localhost';
const OWNER_EMAIL = 'owner@example.com';

const env = vi.hoisted(() => ({
	ORIGIN: 'http://localhost',
	ALLOWED_EMAIL: 'owner@example.com',
	DATABASE_URL: 'postgres://unused',
	GOOGLE_CLIENT_ID: 'test-client-id',
	GOOGLE_CLIENT_SECRET: 'test-client-secret',
	BETTER_AUTH_SECRET: 'test-secret-that-is-at-least-32-characters-long',
	GOOGLE_FAKE_URL: undefined as string | undefined
}));
vi.mock('$app/env/private', () => env);

const database = vi.hoisted(() => ({ testDb: undefined as TestDb | undefined }));
vi.mock(import('../db/index.js'), async (importOriginal) => ({
	...(await importOriginal()),
	createPostgresDb: () => ({ db: database.testDb!.db, close: async () => {} })
}));

let google: FakeGoogle;
const realFetch = globalThis.fetch;

beforeAll(async () => {
	google = await startFakeGoogle();
	env.GOOGLE_FAKE_URL = google.url;
	database.testDb = await createTestDb();
	// The real Google is never reached from a test: it refuses the made-up code.
	globalThis.fetch = (input, init) => {
		const url = input instanceof Request ? input.url : String(input);
		if (/^https:\/\/[^/]*\.googleapis\.com\//.test(url)) {
			return Promise.resolve(Response.json({ error: 'invalid_grant' }, { status: 400 }));
		}
		return realFetch(input, init);
	};
});

afterAll(async () => {
	globalThis.fetch = realFetch;
	await google?.close();
	await database.testDb?.close();
});

it('a production build ignores GOOGLE_FAKE_URL and asks the real Google', async () => {
	const { getAuth } = await import('./index.js');
	const auth = getAuth();

	const response = await signInOverHttp((request) => auth.handler(request), ORIGIN, {
		email: OWNER_EMAIL
	});

	// With the fake, this sign-in would get an auth session. The real Google refuses the code.
	const authSessionCookie = response.headers
		.getSetCookie()
		.some((c) => c.includes('session_token=') && !c.includes('Max-Age=0'));
	expect(authSessionCookie).toBe(false);
	expect(auth.options.rateLimit?.enabled).toBe(true);
});
