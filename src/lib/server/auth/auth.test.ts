import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
	signInOverHttp,
	startFakeGoogle,
	type FakeGoogle
} from '../../../../e2e/fake-google/server.js';
import { createTestDb, type TestDb } from '../db/pglite.js';
import { createAuth, type Auth } from './auth.js';
import { redirectGoogleApis } from './google.js';

const ORIGIN = 'http://localhost';
const ALLOWED_EMAIL = 'owner@example.com';

describe('allow-list', () => {
	let google: FakeGoogle;
	let undoRedirect: () => void;
	let testDb: TestDb;
	let auth: Auth;

	const authFor = (allowedEmail: string) =>
		createAuth({
			db: testDb.db,
			baseURL: ORIGIN,
			secret: 'a-test-secret-that-is-long-enough-for-better-auth',
			googleClientId: 'test-client-id',
			googleClientSecret: 'test-client-secret',
			allowedEmail,
			rateLimit: false
		});

	beforeAll(async () => {
		google = await startFakeGoogle();
		undoRedirect = redirectGoogleApis(google.url);
		testDb = await createTestDb();
		auth = authFor(ALLOWED_EMAIL);
	});

	afterAll(async () => {
		undoRedirect?.();
		await google?.close();
		await testDb?.close();
	});

	const signIn = (email: string, app = auth) =>
		signInOverHttp((request) => app.handler(request), ORIGIN, { email });

	const authSessionCookie = (response: Response) =>
		response.headers
			.getSetCookie()
			.some((c) => c.includes('session_token=') && !c.includes('Max-Age=0'));

	const errorOf = (response: Response) =>
		new URL(response.headers.get('location') ?? '', ORIGIN).searchParams.get('error');

	const userRows = async (email: string) =>
		(await testDb.client.query('select id from "user" where lower(email) = lower($1)', [email]))
			.rows;

	it('a rejected email creates no user row and gets no auth session', async () => {
		const response = await signIn('someone.else@example.com');

		expect(response.status).toBe(302);
		const location = new URL(response.headers.get('location') ?? '', ORIGIN);
		expect(location.pathname).toBe('/settings');
		expect(location.searchParams.get('error')).toBe('ACCOUNT_NOT_ALLOWED');
		expect(authSessionCookie(response)).toBe(false);
		expect(await userRows('someone.else@example.com')).toHaveLength(0);
	});

	it('matches the allowed email without regard to capitals', async () => {
		const app = authFor('New.Owner@Example.com');

		const response = await signIn('NEW.OWNER@example.COM', app);

		expect(errorOf(response)).toBeNull();
		expect(authSessionCookie(response)).toBe(true);
	});

	it('ignores spaces around the allowed email', async () => {
		const app = authFor('  spaced.owner@example.com\n');

		const response = await signIn('spaced.owner@example.com', app);

		expect(errorOf(response)).toBeNull();
		expect(authSessionCookie(response)).toBe(true);
	});

	it('an existing user with another email gets no auth session once the allowed email changes', async () => {
		const first = await signIn('former.owner@example.com', authFor('former.owner@example.com'));
		expect(authSessionCookie(first)).toBe(true);

		const again = await signIn('former.owner@example.com');

		expect(errorOf(again)).toBe('ACCOUNT_NOT_ALLOWED');
		expect(authSessionCookie(again)).toBe(false);
	});
});

describe('email and password', () => {
	let testDb: TestDb;
	let auth: Auth;

	beforeAll(async () => {
		testDb = await createTestDb();
		auth = createAuth({
			db: testDb.db,
			baseURL: ORIGIN,
			secret: 'a-test-secret-that-is-long-enough-for-better-auth',
			googleClientId: 'test-client-id',
			googleClientSecret: 'test-client-secret',
			allowedEmail: ALLOWED_EMAIL,
			rateLimit: false
		});
	});

	afterAll(async () => {
		await testDb?.close();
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
	])('%s %s does not exist', async (method, path) => {
		const response = await auth.handler(
			new Request(`${ORIGIN}/api/auth${path}`, {
				method,
				headers: { 'content-type': 'application/json', origin: ORIGIN },
				body: method === 'POST' ? JSON.stringify({ email: ALLOWED_EMAIL }) : undefined
			})
		);

		expect(response.status).toBe(404);
	});
});
