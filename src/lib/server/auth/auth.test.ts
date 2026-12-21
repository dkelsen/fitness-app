import { afterAll, beforeAll, expect, it } from 'vitest';
import { freshTestDb } from '../../testing/fresh-db.js';
import type { TestDb } from '../db/pglite.js';
import { createAuth, type AuthOptions } from './auth.js';

const ORIGIN = 'http://localhost';

let testDb: TestDb;

beforeAll(async () => {
	testDb = await freshTestDb();
});

afterAll(async () => {
	await testDb?.close();
});

function authWith(options: Partial<AuthOptions> = {}) {
	return createAuth({
		db: testDb.db,
		baseURL: ORIGIN,
		secret: 'a-test-secret-that-is-long-enough-for-better-auth',
		googleClientId: 'test-client-id',
		googleClientSecret: 'test-client-secret',
		allowedEmail: 'owner@example.com',
		...options
	});
}

const startSignIn = (auth: ReturnType<typeof createAuth>, client: string) =>
	auth.handler(
		new Request(`${ORIGIN}/api/auth/sign-in/social`, {
			method: 'POST',
			headers: { 'content-type': 'application/json', origin: ORIGIN, 'x-forwarded-for': client },
			body: JSON.stringify({ provider: 'google', callbackURL: '/settings' })
		})
	);

it('asks Google to let the Owner choose the account', async () => {
	const response = await startSignIn(authWith({ rateLimit: false }), '203.0.113.1');

	const { url } = (await response.json()) as { url: string };
	expect(new URL(url).searchParams.get('prompt')).toBe('select_account');
});

it('limits sign-in attempts from each client when no rate limit option is given', async () => {
	const auth = authWith();
	const first = '203.0.113.10';
	const second = '203.0.113.11';

	const statuses = [];
	for (let attempt = 0; attempt < 4; attempt++) {
		statuses.push((await startSignIn(auth, first)).status);
	}
	const otherClient = (await startSignIn(auth, second)).status;

	expect(statuses).toEqual([200, 200, 200, 429]);
	expect(otherClient).toBe(200);
});
