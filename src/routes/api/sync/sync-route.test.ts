import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import {
	signInOverHttp,
	startFakeGoogle,
	type FakeGoogle
} from '../../../../e2e/fake-google/server.js';
import { createAuth } from '#lib/server/auth/auth.js';
import { createTestDb, type TestDb } from '#lib/server/db/pglite.js';
import type { Change, SyncResponse } from '#lib/sync/protocol.js';
import { NOT_FOUND_ROUTE, routesServing } from '#lib/testing/routes.js';
import type { RequestEvent } from './$types';

const ORIGIN = 'http://localhost';

vi.mock('$app/env/private', () => ({
	ORIGIN: 'http://localhost',
	ALLOWED_EMAIL: 'owner@example.com',
	DATABASE_URL: 'postgres://unused',
	GOOGLE_CLIENT_ID: 'test-client-id',
	GOOGLE_CLIENT_SECRET: 'test-client-secret',
	BETTER_AUTH_SECRET: 'test-secret-that-is-at-least-32-characters-long',
	GOOGLE_FAKE_URL: undefined,
	SYNC_FRESH_START: '1'
}));

const database = vi.hoisted(() => ({ testDb: undefined as TestDb | undefined, opened: 0 }));
vi.mock(import('#lib/server/db/index.js'), async (importOriginal) => ({
	...(await importOriginal()),
	createPostgresDb: () => {
		database.opened += 1;
		return { db: database.testDb!.db, close: async () => {} };
	}
}));

let google: FakeGoogle;

beforeAll(async () => {
	google = await startFakeGoogle();
	database.testDb = await createTestDb();
});

afterAll(async () => {
	await google?.close();
	await database.testDb?.close();
});

const post = async (cookie: string, changes: Change[]) => {
	const { POST } = await import('./+server.js');
	const request = new Request(`${ORIGIN}/api/sync`, {
		method: 'POST',
		headers: { 'content-type': 'application/json', cookie },
		body: JSON.stringify({ deviceId: changes[0]?.deviceId, since: 0, changes })
	});
	return POST({ request } as RequestEvent);
};

it('lets the signed-in Owner sync, with sign-in and sync on one database', async () => {
	const signInAuth = createAuth({
		db: database.testDb!.db,
		baseURL: ORIGIN,
		secret: 'test-secret-that-is-at-least-32-characters-long',
		googleClientId: 'test-client-id',
		googleClientSecret: 'test-client-secret',
		allowedEmail: 'owner@example.com',
		googleApiUrl: google.url
	});
	const callback = await signInOverHttp((request) => signInAuth.handler(request), ORIGIN, {
		email: 'owner@example.com'
	});
	const cookie = callback.headers
		.getSetCookie()
		.map((c) => c.split(';')[0])
		.join('; ');
	const sent: Change = {
		changeId: '0193b3a0-0000-7000-8000-00000000a001',
		deviceId: '0193b3a0-0000-7000-8000-00000000d001',
		recordType: 'note',
		recordId: '0193b3a0-0000-7000-9000-00000000a001',
		field: 'text',
		value: 'from the route',
		clock: '001800000000000:0000:0193b3a0-0000-7000-8000-00000000d001'
	};

	const refused = await post('', [sent]);
	const response = await post(cookie, [sent]);

	expect(refused.status).toBe(401);
	expect(response.status).toBe(200);
	expect(response.headers.get('cache-control')).toBe('no-store');
	const body = (await response.json()) as SyncResponse;
	expect(body.changes).toMatchObject([sent]);
	expect(body.freshStart).toBe(true);
	expect(database.opened).toBe(1);
});

it.each(['/sync-check', '/api/sync-check'])(
	'serves nothing at the removed Sync check %s',
	(path) => {
		expect(routesServing(path)).toEqual([NOT_FOUND_ROUTE]);
	}
);
