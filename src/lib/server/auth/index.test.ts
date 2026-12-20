import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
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
const googleRequests: string[] = [];
let googleAnswersAsTheFake = false;
let productionEnv: typeof env;

beforeAll(async () => {
	google = await startFakeGoogle();
	env.GOOGLE_FAKE_URL = google.url;
	productionEnv = { ...env };
	database.testDb = await createTestDb();
	const noInternetFetch = vi.mocked(globalThis.fetch).getMockImplementation?.();
	if (!noInternetFetch) {
		throw new Error(
			'The no-internet fetch guard is missing: fetch is not a mock. Add src/lib/testing/no-internet.ts to setupFiles.'
		);
	}
	vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
		const url = input instanceof Request ? input.url : String(input);
		if (/^https:\/\/[^/]*\.googleapis\.com\//.test(url)) {
			googleRequests.push(url);
			if (googleAnswersAsTheFake) {
				const fake = `${google.url}${new URL(url).pathname}`;
				return noInternetFetch(input instanceof Request ? new Request(fake, input) : fake, init);
			}
			return Promise.resolve(Response.json({ error: 'invalid_grant' }, { status: 400 }));
		}
		return noInternetFetch(input, init);
	});
});

afterAll(async () => {
	vi.restoreAllMocks();
	await google?.close();
	await database.testDb?.close();
});

it('a production build ignores GOOGLE_FAKE_URL and asks the real Google', async () => {
	const { getAuth } = await import('./index.js');
	const auth = getAuth();

	const response = await signInOverHttp((request) => auth.handler(request), ORIGIN, {
		email: OWNER_EMAIL
	});

	const authSessionCookie = response.headers
		.getSetCookie()
		.some((c) => c.includes('session_token=') && !c.includes('Max-Age=0'));
	expect(authSessionCookie).toBe(false);
	expect(googleRequests).toContain('https://oauth2.googleapis.com/token');
	expect(auth.options.rateLimit?.enabled).toBe(true);
});

beforeEach(() => {
	expect(env.GOOGLE_FAKE_URL).toBe(google.url);
});

afterEach(() => {
	Object.assign(env, productionEnv);
	googleAnswersAsTheFake = false;
});

async function freshGetAuth() {
	vi.resetModules();
	const { getAuth } = await import('./index.js');
	return getAuth;
}

const hasAuthSession = (response: Response) =>
	response.headers
		.getSetCookie()
		.some((c) => c.includes('session_token=') && !c.includes('Max-Age=0'));

it.each([
	'ORIGIN',
	'BETTER_AUTH_SECRET',
	'GOOGLE_CLIENT_ID',
	'GOOGLE_CLIENT_SECRET',
	'ALLOWED_EMAIL'
] as const)('stops with a clear error when %s is not set', async (name) => {
	env[name] = '';
	const getAuth = await freshGetAuth();

	expect(() => getAuth()).toThrow(`${name} is not set (see .env.example)`);
});

it('gives the same auth each time', async () => {
	const getAuth = await freshGetAuth();

	expect(getAuth()).toBe(getAuth());
});

it('a production build does not say it is in test mode', async () => {
	const warn = vi.spyOn(console, 'warn');
	const getAuth = await freshGetAuth();

	getAuth();

	expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('TEST MODE'));
});

it.each([
	['POST', '/sign-up/email'],
	['POST', '/sign-in/email'],
	['POST', '/request-password-reset'],
	['POST', '/reset-password'],
	['POST', '/change-password'],
	['POST', '/verify-password'],
	['POST', '/send-verification-email'],
	['GET', '/verify-email'],
	['POST', '/change-email']
])('a production build has no %s %s', async (method, path) => {
	const auth = (await freshGetAuth())();

	const response = await auth.handler(
		new Request(`${ORIGIN}/api/auth${path}`, {
			method,
			headers: { 'content-type': 'application/json', origin: ORIGIN },
			body: method === 'POST' ? JSON.stringify({ email: OWNER_EMAIL }) : undefined
		})
	);

	expect(response.status).toBe(404);
});

it('a production build gives the Owner an Auth Session of 365 days', async () => {
	googleAnswersAsTheFake = true;
	const auth = (await freshGetAuth())();

	const response = await signInOverHttp((request) => auth.handler(request), ORIGIN, {
		email: OWNER_EMAIL
	});

	const cookie = response.headers.getSetCookie().find((c) => c.includes('session_token='));
	expect(cookie).toMatch(/Max-Age=31536000(;|$)/);
});

it('a production build refuses another email with ACCOUNT_NOT_ALLOWED', async () => {
	googleAnswersAsTheFake = true;
	const auth = (await freshGetAuth())();

	const response = await signInOverHttp((request) => auth.handler(request), ORIGIN, {
		email: 'someone.else@example.com'
	});

	const location = new URL(response.headers.get('location') ?? '', ORIGIN);
	expect(location.searchParams.get('error')).toBe('ACCOUNT_NOT_ALLOWED');
	expect(hasAuthSession(response)).toBe(false);
});
