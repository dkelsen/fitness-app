// POST /api/sync on PGlite, with a real Better Auth sign-in through the fake Google.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import {
	signInOverHttp,
	startFakeGoogle,
	type FakeGoogle
} from '../../../../e2e/fake-google/server.js';
import type { Change, LoggedChange, SyncRequest, SyncResponse } from '../../sync/protocol.js';
import { createAuth, type Auth } from '../auth/auth.js';
import { redirectGoogleApis } from '../auth/google.js';
import { createTestDb, type TestDb } from '../db/pglite.js';
import { createSyncHandler } from './sync.js';

/** The SQL that scripts/restore.sh runs after pg_restore to raise the restore number. */
const RESTORE_NUMBER_SQL = /^RESTORE_NUMBER_SQL="(.+)"$/m.exec(
	readFileSync(resolve(import.meta.dirname, '../../../../scripts/restore.sh'), 'utf8')
)?.[1] as string;

const ORIGIN = 'http://localhost';
const OWNER_EMAIL = 'owner@example.com';
const PHONE = '0193b3a0-0000-7000-8000-000000000001';
const LAPTOP = '0193b3a0-0000-7000-8000-000000000002';
const DAY = 24 * 60 * 60 * 1000;

let google: FakeGoogle;
let undoRedirect: () => void;
let testDb: TestDb;
let auth: Auth;
let ownerCookie: string;

beforeAll(async () => {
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
	ownerCookie = await signIn(OWNER_EMAIL);
});

afterAll(async () => {
	undoRedirect?.();
	await google?.close();
	await testDb?.close();
});

async function signIn(email: string, app = auth): Promise<string> {
	const callback = await signInOverHttp((request) => app.handler(request), ORIGIN, { email });
	return callback.headers
		.getSetCookie()
		.map((c) => c.split(';')[0])
		.join('; ');
}

const sync = createSyncHandlerFor(OWNER_EMAIL);

function createSyncHandlerFor(allowedEmail: string) {
	return (body: SyncRequest, cookie: string = ownerCookie) =>
		createSyncHandler({ db: testDb.db, auth, allowedEmail })(
			new Request(`${ORIGIN}/api/sync`, {
				method: 'POST',
				headers: { 'content-type': 'application/json', cookie },
				body: JSON.stringify(body)
			})
		);
}

let counter = 0;
/** A new change with unique ids. Ids are UUIDs, made unique by a counter. */
function change(deviceId: string, field: string, value: unknown): Change {
	counter += 1;
	const n = counter.toString(16).padStart(12, '0');
	return {
		changeId: `0193b3a0-0000-7000-8000-${n}`,
		deviceId,
		recordType: 'note',
		recordId: '0193b3a0-0000-7000-9000-000000000001',
		field,
		value,
		clock: `${String(1_800_000_000_000 + counter).padStart(15, '0')}:0000:${deviceId}`
	};
}

async function syncOk(body: SyncRequest, cookie?: string): Promise<SyncResponse> {
	const response = await sync(body, cookie);
	expect(response.status).toBe(200);
	return (await response.json()) as SyncResponse;
}

function withoutSeq(logged: LoggedChange): Change {
	const { seq, ...rest } = logged;
	expect(seq).toBeGreaterThan(0);
	return rest;
}

describe('POST /api/sync', () => {
	it('returns the changes sent to a later request with a smaller since, in seq order', async () => {
		const start = await syncOk({ deviceId: LAPTOP, since: 0, changes: [] });
		const fromPhone = [
			change(PHONE, 'text', 'Bench 5x5'),
			change(PHONE, 'pinned', true),
			change(PHONE, 'tags', { a: [1, 2] })
		];
		const fromLaptop = [change(LAPTOP, 'text', 'Squat 3x8')];

		const phoneAnswer = await syncOk({ deviceId: PHONE, since: start.nextSeq, changes: fromPhone });
		await syncOk({ deviceId: LAPTOP, since: start.nextSeq, changes: fromLaptop });
		const laptop = await syncOk({ deviceId: LAPTOP, since: start.nextSeq, changes: [] });

		// The phone's own changes come back to it too.
		expect(phoneAnswer.changes.map(withoutSeq)).toEqual(fromPhone);
		expect(laptop.changes.map(withoutSeq)).toEqual([...fromPhone, ...fromLaptop]);
		const seqs = laptop.changes.map((c) => c.seq);
		expect(seqs).toEqual([...seqs].sort((a, b) => a - b));
		expect(seqs.every((s) => s > start.nextSeq)).toBe(true);
		expect(laptop.nextSeq).toBe(seqs.at(-1));
		expect(laptop.more).toBe(false);

		const later = await syncOk({ deviceId: LAPTOP, since: seqs[1], changes: [] });
		expect(later.changes.map((c) => c.value)).toEqual([{ a: [1, 2] }, 'Squat 3x8']);
	});

	it('stores each change once when the same changes are sent twice', async () => {
		const start = await syncOk({ deviceId: PHONE, since: 0, changes: [] });
		const first = change(PHONE, 'text', 'Deadlift');
		const second = change(PHONE, 'deleted', true);

		await syncOk({ deviceId: PHONE, since: start.nextSeq, changes: [first] });
		// The answer was lost, so the phone sends both again, then the first once more.
		await syncOk({ deviceId: PHONE, since: start.nextSeq, changes: [first, second] });
		await syncOk({ deviceId: PHONE, since: start.nextSeq, changes: [first] });
		await syncOk({ deviceId: PHONE, since: start.nextSeq, changes: [second, second] });
		const pulled = await syncOk({ deviceId: LAPTOP, since: start.nextSeq, changes: [] });

		expect(pulled.changes.map((c) => c.changeId)).toEqual([first.changeId, second.changeId]);
	});

	it('carries the restore number in every sync response, and the restore script raises it', async () => {
		const first = await syncOk({ deviceId: PHONE, since: 0, changes: [] });
		const withChanges = await syncOk({
			deviceId: PHONE,
			since: first.nextSeq,
			changes: [change(PHONE, 'text', 'Rows')]
		});
		expect(first.restoreNumber).toBe(0);
		expect(withChanges.restoreNumber).toBe(0);

		// The SQL that scripts/restore.sh runs after pg_restore.
		await testDb.client.query(RESTORE_NUMBER_SQL);

		const after = await syncOk({ deviceId: PHONE, since: withChanges.nextSeq, changes: [] });
		expect(after.restoreNumber).toBe(1);
	});
});

describe('POST /api/sync access', () => {
	/** Whether `changes` reached the log, seen by the signed-in Owner. */
	async function stored(changes: Change[]) {
		const all = await syncOk({ deviceId: LAPTOP, since: 0, changes: [] });
		const ids = new Set(all.changes.map((c) => c.changeId));
		return changes.some((c) => ids.has(c.changeId));
	}

	it('answers 401 and stores nothing without an auth session', async () => {
		const sent = [change(PHONE, 'text', 'no auth session')];

		const response = await sync({ deviceId: PHONE, since: 0, changes: sent }, '');

		expect(response.status).toBe(401);
		expect(await stored(sent)).toBe(false);
	});

	it('answers 401 and stores nothing when the auth session has expired', async () => {
		const signedInAt = Date.now();
		vi.useFakeTimers({ toFake: ['Date'] });
		try {
			vi.setSystemTime(signedInAt);
			const cookie = await signIn(OWNER_EMAIL);
			const sent = [change(PHONE, 'text', 'expired auth session')];

			vi.setSystemTime(signedInAt + 366 * DAY);
			const response = await sync({ deviceId: PHONE, since: 0, changes: sent }, cookie);

			expect(response.status).toBe(401);
			vi.setSystemTime(signedInAt);
			expect(await stored(sent)).toBe(false);
		} finally {
			vi.useRealTimers();
		}
	});

	it('answers 403 and stores nothing when ALLOWED_EMAIL changed after sign-in', async () => {
		const syncAfterChange = createSyncHandlerFor('new.owner@example.com');
		const sent = [change(PHONE, 'text', 'former owner')];

		const response = await syncAfterChange({ deviceId: PHONE, since: 0, changes: sent });

		expect(response.status).toBe(403);
		expect(await stored(sent)).toBe(false);
	});

	it('matches ALLOWED_EMAIL without regard to capitals or spaces around it', async () => {
		const syncSpelledDifferently = createSyncHandlerFor('  Owner@Example.COM\n');

		const response = await syncSpelledDifferently({ deviceId: PHONE, since: 0, changes: [] });

		expect(response.status).toBe(200);
	});
});
