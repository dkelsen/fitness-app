// POST /api/sync on PGlite, with a real Better Auth sign-in through the fake Google.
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
import { RESTORE_NUMBER_SQL } from '../../testing/restore-number.js';
import { createSyncHandler } from './sync.js';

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

/** Every change after `since`, page by page, and the `nextSeq` at the end of the log. */
async function pullAll(since = 0): Promise<{ changes: LoggedChange[]; nextSeq: number }> {
	const changes: LoggedChange[] = [];
	for (;;) {
		const page = await syncOk({ deviceId: LAPTOP, since, changes: [] });
		changes.push(...page.changes);
		since = page.nextSeq;
		if (!page.more) return { changes, nextSeq: since };
	}
}

function withoutSeq(logged: LoggedChange): Change {
	const { seq, ...rest } = logged;
	expect(seq).toBeGreaterThan(0);
	return rest;
}

describe('POST /api/sync', () => {
	it('returns the changes sent to a later request with a smaller since, in seq order', async () => {
		const start = await pullAll();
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
		const start = await pullAll();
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

	it('answers with restore number 0 when the sync meta row is missing, and makes the row', async () => {
		await testDb.client.query('delete from sync_meta');

		const first = await syncOk({ deviceId: PHONE, since: 0, changes: [] });
		const again = await syncOk({ deviceId: PHONE, since: first.nextSeq, changes: [] });
		const raised = await testDb.client.query<{ restore_number: number }>(RESTORE_NUMBER_SQL);
		const after = await syncOk({ deviceId: PHONE, since: first.nextSeq, changes: [] });

		expect([first.restoreNumber, again.restoreNumber]).toEqual([0, 0]);
		// The script's UPDATE found the row the sync made.
		expect(raised.rows).toEqual([{ restore_number: 1 }]);
		expect(after.restoreNumber).toBe(1);
	});

	it('raises the restore number to 1 when the restore finds no sync meta row', async () => {
		await testDb.client.query('delete from sync_meta');

		const raised = await testDb.client.query<{ restore_number: number }>(RESTORE_NUMBER_SQL);
		const after = await syncOk({ deviceId: PHONE, since: 0, changes: [] });

		expect(raised.rows).toEqual([{ restore_number: 1 }]);
		expect(after.restoreNumber).toBe(1);
	});

	it('carries the same change log ID in every sync response, also after a restart and a backup restore', async () => {
		const first = await syncOk({ deviceId: PHONE, since: 0, changes: [] });
		const withChanges = await syncOk({
			deviceId: PHONE,
			since: first.nextSeq,
			changes: [change(PHONE, 'text', 'change log ID')]
		});
		// A restart: a new handler on the same database.
		const restarted = await createSyncHandler({ db: testDb.db, auth, allowedEmail: OWNER_EMAIL })(
			new Request(`${ORIGIN}/api/sync`, {
				method: 'POST',
				headers: { 'content-type': 'application/json', cookie: ownerCookie },
				body: JSON.stringify({ deviceId: PHONE, since: 0, changes: [] })
			})
		);
		const afterRestart = (await restarted.json()) as SyncResponse;
		await testDb.client.query(RESTORE_NUMBER_SQL);
		const afterRestore = await syncOk({ deviceId: PHONE, since: 0, changes: [] });

		expect(first.changeLogId).toMatch(
			/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
		);
		expect([withChanges.changeLogId, afterRestart.changeLogId, afterRestore.changeLogId]).toEqual([
			first.changeLogId,
			first.changeLogId,
			first.changeLogId
		]);
	});

	it('gives a database that has no sync meta row yet a new change log ID, then keeps it', async () => {
		const before = await syncOk({ deviceId: PHONE, since: 0, changes: [] });
		// Like a staging reset: the database starts empty, and its log gets a new identity.
		await testDb.client.query('delete from sync_meta');

		const first = await syncOk({ deviceId: PHONE, since: 0, changes: [] });
		const again = await syncOk({ deviceId: PHONE, since: 0, changes: [] });

		expect(first.changeLogId).not.toBe(before.changeLogId);
		expect(again.changeLogId).toBe(first.changeLogId);
	});

	it('stores no change from a Device that names another change log ID, and answers with its own', async () => {
		const start = await pullAll();
		const { changeLogId } = await syncOk({ deviceId: PHONE, since: start.nextSeq, changes: [] });
		const otherLog = '0193b3a0-0000-7000-a000-000000000001';
		const forOtherLog = change(PHONE, 'text', 'for the old log');
		const forThisLog = change(PHONE, 'text', 'for this log');

		const refused = await syncOk({
			deviceId: PHONE,
			since: start.nextSeq,
			changeLogId: otherLog,
			changes: [forOtherLog]
		});
		const stored = await syncOk({
			deviceId: PHONE,
			since: start.nextSeq,
			changeLogId,
			changes: [forThisLog]
		});

		expect(refused.changeLogId).toBe(changeLogId);
		expect(refused.changes).toEqual([]);
		expect(stored.changes.map(withoutSeq)).toEqual([forThisLog]);
	});

	it('says a fresh start is allowed only when the handler is set up to allow it', async () => {
		const handle = (freshStart?: boolean) =>
			createSyncHandler({ db: testDb.db, auth, allowedEmail: OWNER_EMAIL, freshStart })(
				new Request(`${ORIGIN}/api/sync`, {
					method: 'POST',
					headers: { 'content-type': 'application/json', cookie: ownerCookie },
					body: JSON.stringify({ deviceId: PHONE, since: 0, changes: [] })
				})
			);
		const answers = [await handle(true), await handle(false), await handle(undefined)];
		const bodies = (await Promise.all(answers.map((a) => a.json()))) as SyncResponse[];

		expect(bodies.map((body) => body.freshStart)).toEqual([true, false, false]);
	});

	it('returns at most 1000 changes, with more and the nextSeq to continue from', async () => {
		const start = await pullAll();
		const sent = Array.from({ length: 1001 }, (_, i) => change(PHONE, 'text', `change ${i}`));
		for (let i = 0; i < sent.length; i += 500)
			await syncOk({ deviceId: PHONE, since: start.nextSeq, changes: sent.slice(i, i + 500) });

		const first = await syncOk({ deviceId: LAPTOP, since: start.nextSeq, changes: [] });
		const second = await syncOk({ deviceId: LAPTOP, since: first.nextSeq, changes: [] });

		expect(first.changes).toHaveLength(1000);
		expect(first.more).toBe(true);
		expect(first.nextSeq).toBe(first.changes[999].seq);
		expect(second.more).toBe(false);
		expect([...first.changes, ...second.changes].map(withoutSeq)).toEqual(sent);
		// Exactly 1000 left: one full page, and nothing more.
		const lastFull = await syncOk({ deviceId: LAPTOP, since: first.changes[0].seq, changes: [] });
		expect(lastFull.changes).toHaveLength(1000);
		expect(lastFull.more).toBe(false);
	});
});

describe('POST /api/sync access', () => {
	/** Whether `changes` reached the log, seen by the signed-in Owner. */
	async function stored(changes: Change[]) {
		const all = await pullAll();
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

describe('POST /api/sync shape check', () => {
	/** Whether any of `changes` reached the log, seen by the signed-in Owner. */
	async function anyStored(changes: Change[]) {
		const all = await pullAll();
		const ids = new Set(all.changes.map((c) => c.changeId));
		return changes.some((c) => ids.has(c.changeId));
	}

	const badChanges: [string, (c: Change) => unknown][] = [
		['a change_id that is not a UUID', (c) => ({ ...c, changeId: 'not-a-uuid' })],
		['a change_id in capitals', (c) => ({ ...c, changeId: c.changeId.toUpperCase() })],
		['a change_id with text before it', (c) => ({ ...c, changeId: `id:${c.changeId}` })],
		['a record_id in a list', (c) => ({ ...c, recordId: [c.recordId] })],
		['a device_id that is not a UUID', (c) => ({ ...c, deviceId: '1234' })],
		['a record_id that is not a UUID', (c) => ({ ...c, recordId: `${c.recordId}0` })],
		['a record_id that is a number', (c) => ({ ...c, recordId: 7 })],
		['an empty record_type', (c) => ({ ...c, recordType: '' })],
		['a record_type of 65 characters', (c) => ({ ...c, recordType: 'r'.repeat(65) })],
		['a record_type that is not a string', (c) => ({ ...c, recordType: ['note'] })],
		['an empty field', (c) => ({ ...c, field: '' })],
		['a field of 65 characters', (c) => ({ ...c, field: 'f'.repeat(65) })],
		['a field that is not a string', (c) => ({ ...c, field: null })],
		['a clock that is not well formed', (c) => ({ ...c, clock: '2026-12-13T10:00:00Z' })],
		['a clock with no device id', (c) => ({ ...c, clock: c.clock.slice(0, 21) })],
		['a clock in a list', (c) => ({ ...c, clock: [c.clock] })],
		['a clock of another Device', (c) => ({ ...c, clock: c.clock.replace(PHONE, LAPTOP) })],
		['a missing clock', (c) => ({ ...c, clock: undefined })],
		['a value over 64 KB', (c) => ({ ...c, value: 'x'.repeat(64 * 1024 - 1) })],
		['a value over 64 KB in UTF-8', (c) => ({ ...c, value: 'é'.repeat(32 * 1024) })],
		// Postgres refuses these in text and jsonb: without the check, the insert fails (500).
		['a value with a NUL character', (c) => ({ ...c, value: 'Bench\u00005x5' })],
		['a value with a lone surrogate', (c) => ({ ...c, value: 'Bench \ud83d' })],
		['a NUL character deep in a value', (c) => ({ ...c, value: { sets: [{ note: 'a\u0000' }] } })],
		['a lone surrogate deep in a value', (c) => ({ ...c, value: [1, ['\udc00']] })],
		['a NUL character in a key of a value', (c) => ({ ...c, value: { 'a\u0000': 1 } })],
		['a lone surrogate in a key of a value', (c) => ({ ...c, value: { '\ud800': 1 } })],
		['a record_type with a NUL character', (c) => ({ ...c, recordType: 'no\u0000te' })],
		['a field with a lone surrogate', (c) => ({ ...c, field: 'text\ud800' })],
		['a change that is not an object', () => 'text=Bench'],
		['a change that is null', () => null]
	];

	it.each(badChanges)(
		'refuses the whole batch with 400 and stores nothing for %s',
		async (_, spoil) => {
			const good = [change(PHONE, 'text', 'good before'), change(PHONE, 'text', 'good after')];
			const bad = change(PHONE, 'text', 'bad');
			const sent = [good[0], spoil(bad), good[1]];

			const response = await sync({ deviceId: PHONE, since: 0, changes: sent as Change[] });

			expect(response.status).toBe(400);
			expect(await anyStored([...good, bad])).toBe(false);
		}
	);

	it('accepts names of 64 characters and a value of 64 KB', async () => {
		// The value is 64 KB as JSON, with its two quotes.
		const longest = {
			...change(PHONE, 'f'.repeat(64), 'x'.repeat(64 * 1024 - 2)),
			recordType: 'r'.repeat(64)
		};

		const start = await pullAll();
		const answer = await syncOk({ deviceId: PHONE, since: start.nextSeq, changes: [longest] });

		expect(answer.changes.find((c) => c.changeId === longest.changeId)).toMatchObject(longest);
	});

	it('accepts a value with an emoji, other control characters and a surrogate pair', async () => {
		const unusual = change(PHONE, 'text', { 'set 😀': ['\u0001\t\n', '\ud83d\ude00'] });

		const start = await pullAll();
		const answer = await syncOk({ deviceId: PHONE, since: start.nextSeq, changes: [unusual] });

		expect(answer.changes.find((c) => c.changeId === unusual.changeId)).toMatchObject(unusual);
	});

	it('refuses a batch of 501 changes with 400 and stores nothing', async () => {
		const sent = Array.from({ length: 501 }, (_, i) => change(PHONE, 'text', `change ${i}`));

		const response = await sync({ deviceId: PHONE, since: 0, changes: sent });

		expect(response.status).toBe(400);
		expect(await anyStored(sent)).toBe(false);
	});

	it('refuses the whole batch with 400 and stores nothing for a value nested 20000 deep', async () => {
		// Built as text: the value is too deep for JSON.stringify, on a Device too.
		const good = change(PHONE, 'text', 'good');
		const bad = change(PHONE, 'text', null);
		const deep = '['.repeat(20_000) + ']'.repeat(20_000);
		const badText = JSON.stringify(bad).replace('"value":null', `"value":${deep}`);
		const body = `{"deviceId":"${PHONE}","since":0,"changes":[${JSON.stringify(good)},${badText}]}`;
		const handle = createSyncHandler({ db: testDb.db, auth, allowedEmail: OWNER_EMAIL });

		const response = await handle(
			new Request(`${ORIGIN}/api/sync`, {
				method: 'POST',
				headers: { 'content-type': 'application/json', cookie: ownerCookie },
				body
			})
		);

		expect(response.status).toBe(400);
		expect(await anyStored([good, bad])).toBe(false);
	});

	it.each([
		['a body that is not JSON', 'deviceId=1'],
		['a request with no changes list', JSON.stringify({ deviceId: PHONE, since: 0 })],
		['a deviceId that is not a UUID', JSON.stringify({ deviceId: 'x', since: 0, changes: [] })],
		['a negative since', JSON.stringify({ deviceId: PHONE, since: -1, changes: [] })],
		['a since that is not whole', JSON.stringify({ deviceId: PHONE, since: 1.5, changes: [] })],
		['a since that is text', JSON.stringify({ deviceId: PHONE, since: '0', changes: [] })],
		[
			'a changeLogId that is not a UUID',
			JSON.stringify({ deviceId: PHONE, since: 0, changeLogId: 'staging', changes: [] })
		]
	])('answers 400 to %s', async (_, body) => {
		const handle = createSyncHandler({ db: testDb.db, auth, allowedEmail: OWNER_EMAIL });

		const response = await handle(
			new Request(`${ORIGIN}/api/sync`, {
				method: 'POST',
				headers: { 'content-type': 'application/json', cookie: ownerCookie },
				body
			})
		);

		expect(response.status).toBe(400);
	});
});
