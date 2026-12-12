// The auth session lasts a year and renews when used, so the owner almost never signs in again.
// The browser can't wait a day, so this runs on the server with the clock moved forward.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	signInOverHttp,
	startFakeGoogle,
	type FakeGoogle
} from '../../../../e2e/fake-google/server.js';
import { createTestDb, type TestDb } from '../db/pglite.js';
import { createAuth, type Auth } from './auth.js';
import { redirectGoogleApis } from './google.js';

const ORIGIN = 'http://localhost';
const OWNER_EMAIL = 'owner@example.com';
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

let google: FakeGoogle;
let undoRedirect: () => void;
let testDb: TestDb;
let auth: Auth;

beforeEach(async () => {
	google = await startFakeGoogle();
	undoRedirect = redirectGoogleApis(google.url);
	testDb = await createTestDb();
	auth = createAuth({
		db: testDb.db,
		baseURL: ORIGIN,
		secret: 'test-secret-that-is-at-least-32-characters-long',
		googleClientId: 'test-client-id',
		googleClientSecret: 'test-client-secret',
		allowedEmail: OWNER_EMAIL,
		rateLimit: false
	});
	// Only the clock is fake; timers and the database run as usual.
	vi.useFakeTimers({ toFake: ['Date'] });
});

afterEach(async () => {
	vi.useRealTimers();
	undoRedirect();
	await google.close();
	await testDb.close();
});

const handle = (request: Request) => auth.handler(request);

function cookieHeader(response: Response) {
	return response.headers
		.getSetCookie()
		.map((c) => c.split(';')[0])
		.join('; ');
}

/** Asks the server for the auth session the way the app does, and returns when it expires. */
async function authSessionExpiry(cookie: string): Promise<number | null> {
	const response = await handle(
		new Request(`${ORIGIN}/api/auth/get-session`, { headers: { cookie } })
	);
	const body = (await response.json()) as { session: { expiresAt: string } } | null;
	return body ? new Date(body.session.expiresAt).getTime() : null;
}

describe('the auth session', () => {
	it('lasts 365 days from sign-in', async () => {
		const signedInAt = Date.now();
		vi.setSystemTime(signedInAt);

		const callback = await signInOverHttp(handle, ORIGIN, { email: OWNER_EMAIL });

		const authSessionCookie = callback.headers
			.getSetCookie()
			.find((c) => c.includes('session_token='));
		expect(authSessionCookie).toMatch(/Max-Age=31536000(;|$)/);
		expect(await authSessionExpiry(cookieHeader(callback))).toBe(signedInAt + 365 * DAY);
	});

	it('renews to 365 days when used more than a day after the last renewal', async () => {
		const signedInAt = Date.now();
		vi.setSystemTime(signedInAt);
		const cookie = cookieHeader(await signInOverHttp(handle, ORIGIN, { email: OWNER_EMAIL }));

		// Within a day: no renewal.
		vi.setSystemTime(signedInAt + 23 * HOUR);
		expect(await authSessionExpiry(cookie)).toBe(signedInAt + 365 * DAY);

		// After a day: a full year again from now.
		const usedAt = signedInAt + 25 * HOUR;
		vi.setSystemTime(usedAt);
		expect(await authSessionExpiry(cookie)).toBe(usedAt + 365 * DAY);
	});

	it('still holds after 364 days', async () => {
		const signedInAt = Date.now();
		vi.setSystemTime(signedInAt);
		const cookie = cookieHeader(await signInOverHttp(handle, ORIGIN, { email: OWNER_EMAIL }));

		vi.setSystemTime(signedInAt + 364 * DAY);
		expect(await authSessionExpiry(cookie)).not.toBeNull();
	});
});
