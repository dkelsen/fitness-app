import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
	signInOverHttp,
	startFakeGoogle,
	type FakeGoogle
} from '../../../../e2e/fake-google/server.js';
import type { Change, LoggedChange, SyncRequest, SyncResponse } from '../../sync/protocol.js';
import { createAuth, type Auth } from '../auth/auth.js';
import { redirectGoogleApis } from '../auth/google.js';
import { createTestDb, type TestDb } from '../db/pglite.js';
import { appendInSeqOrder, createSyncHandler } from './sync.js';

const ORIGIN = 'http://localhost';
const OWNER_EMAIL = 'owner@example.com';
const PHONE = '0193b3a0-0000-7000-8000-000000000001';
const LAPTOP = '0193b3a0-0000-7000-8000-000000000002';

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
	it('gives changes from two Devices that push at the same time one seq each, in order, with no gap', async () => {
		const start = await pullAll();
		const fromPhone = Array.from({ length: 20 }, (_, i) => change(PHONE, `p${i}`, i));
		const fromLaptop = Array.from({ length: 20 }, (_, i) => change(LAPTOP, `l${i}`, i));

		await Promise.all([
			appendInSeqOrder(testDb.db, fromPhone),
			appendInSeqOrder(testDb.db, fromLaptop)
		]);
		const pulled = await pullAll(start.nextSeq);

		const seqs = pulled.changes.map((c) => c.seq);
		const first = seqs[0];
		expect(seqs).toEqual(seqs.map((_, i) => first + i));
		expect(new Set(pulled.changes.map((c) => c.changeId)).size).toBe(40);
		for (const batch of [fromPhone, fromLaptop]) {
			const ids = batch.map((c) => c.changeId);
			const stored = pulled.changes.filter((c) => ids.includes(c.changeId));
			expect(stored.map(withoutSeq)).toEqual(batch);
			const batchSeqs = stored.map((c) => c.seq);
			expect(batchSeqs).toEqual(batchSeqs.map((_, i) => batchSeqs[0] + i));
		}
	});
});
