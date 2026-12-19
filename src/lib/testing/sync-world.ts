import { Dexie } from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import {
	signInOverHttp,
	startFakeGoogle,
	type FakeGoogle
} from '../../../e2e/fake-google/server.js';
import { createAuth, type Auth } from '../server/auth/auth.js';
import { redirectGoogleApis } from '../server/auth/google.js';
import type { TestDb } from '../server/db/pglite.js';
import { freshTestDb, type DataDir } from './fresh-db.js';
import { createSyncHandler } from '../server/sync/sync.js';
import type { SyncRequest, SyncResponse } from '../sync/protocol.js';
import { openStore, type RecordType, type Store, type StoreOptions } from '../sync/store.js';
import { RESTORE_NUMBER_SQL } from './restore-number.js';

Dexie.dependencies.indexedDB ??= new IDBFactory();
Dexie.dependencies.IDBKeyRange ??= IDBKeyRange;

export const ORIGIN = 'http://localhost';
export const OWNER_EMAIL = 'owner@example.com';

export type Fetch = (input: string, init?: RequestInit) => Promise<Response>;

export interface DeviceOptions {
	recordTypes?: RecordType[];
	fetch?: Fetch;
	now?: StoreOptions['now'];
	appVersion?: StoreOptions['appVersion'];
	schemaVersion?: StoreOptions['schemaVersion'];
	safetyRules?: StoreOptions['safetyRules'];
}

export interface SyncWorld {
	device(options?: DeviceOptions): Promise<Store>;
	update(device: Store, options?: DeviceOptions): Promise<Store>;
	signIn(email: string): Promise<string>;
	fetchAs(cookie: string, options?: { allowedEmail?: string; freshStart?: boolean }): Fetch;
	backup(): Promise<Backup>;
	restore(backup: Backup): Promise<void>;
	resetLog(): Promise<void>;
	sql<Row>(text: string, params?: unknown[]): Promise<Row[]>;
	ownerCookie: string;
	ownerFetch: Fetch;
	dataDir(): Promise<DataDir>;
	close(): Promise<void>;
}

export interface Backup {
	seq: number;
	sequence: { last_value: number; is_called: boolean };
}

export interface Exchange {
	request: SyncRequest;
	status: number;
	response: SyncResponse | undefined;
}

export function recording(fetch: Fetch): { fetch: Fetch; exchanges: Exchange[] } {
	const exchanges: Exchange[] = [];
	return {
		exchanges,
		async fetch(input, init) {
			const response = await fetch(input, init);
			exchanges.push({
				request: JSON.parse(init?.body as string) as SyncRequest,
				status: response.status,
				response: response.ok ? ((await response.clone().json()) as SyncResponse) : undefined
			});
			return response;
		}
	};
}

export async function createSyncWorld(
	options: {
		recordTypes?: RecordType[];
		freshStart?: boolean;
		safetyRules?: StoreOptions['safetyRules'];
		dataDir?: DataDir;
	} = {}
): Promise<SyncWorld> {
	const google: FakeGoogle = await startFakeGoogle();
	const undoRedirect = redirectGoogleApis(google.url);
	const testDb: TestDb = await freshTestDb(options.dataDir);
	const auth: Auth = createAuth({
		db: testDb.db,
		baseURL: ORIGIN,
		secret: 'test-secret-that-is-at-least-32-characters-long',
		googleClientId: 'test-client-id',
		googleClientSecret: 'test-client-secret',
		allowedEmail: OWNER_EMAIL,
		rateLimit: false
	});
	const stores: Store[] = [];
	const databases = new Map<Store, IDBFactory>();

	async function open(indexedDB: IDBFactory, deviceOptions: DeviceOptions): Promise<Store> {
		const store = await openStore({
			indexedDB,
			IDBKeyRange,
			recordTypes: deviceOptions.recordTypes ?? options.recordTypes ?? [],
			fetch: deviceOptions.fetch ?? ownerFetch,
			now: deviceOptions.now,
			appVersion: deviceOptions.appVersion,
			schemaVersion: deviceOptions.schemaVersion,
			safetyRules: deviceOptions.safetyRules ?? options.safetyRules
		});
		stores.push(store);
		databases.set(store, indexedDB);
		return store;
	}

	async function signIn(email: string): Promise<string> {
		const callback = await signInOverHttp((request) => auth.handler(request), ORIGIN, { email });
		return callback.headers
			.getSetCookie()
			.map((c) => c.split(';')[0])
			.join('; ');
	}

	function fetchAs(
		cookie: string,
		{ allowedEmail = OWNER_EMAIL, freshStart = options.freshStart } = {}
	): Fetch {
		const handle = createSyncHandler({ db: testDb.db, auth, allowedEmail, freshStart });
		return async (input, init = {}) => {
			const url = new URL(input, ORIGIN);
			if (url.pathname !== '/api/sync' || init.method !== 'POST')
				return new Response(null, { status: 404 });
			const headers = new Headers(init.headers);
			headers.set('cookie', cookie);
			return handle(new Request(url, { ...init, headers }));
		};
	}

	const ownerCookie = await signIn(OWNER_EMAIL);
	const ownerFetch = fetchAs(ownerCookie);

	return {
		ownerCookie,
		ownerFetch,
		signIn,
		fetchAs,
		device: (deviceOptions = {}) => open(new IDBFactory(), deviceOptions),
		async update(device, deviceOptions = {}) {
			const indexedDB = databases.get(device);
			if (!indexedDB) throw new Error('Not a Device of this world');
			device.close();
			return open(indexedDB, deviceOptions);
		},
		async backup() {
			const client = testDb.client;
			const [log] = (
				await client.query<{ seq: number }>(
					'select coalesce(max(seq), 0)::int as seq from change_log'
				)
			).rows;
			const [sequence] = (
				await client.query<Backup['sequence']>(
					'select last_value::int, is_called from change_log_seq_seq'
				)
			).rows;
			return { seq: log.seq, sequence };
		},
		async restore(backup) {
			const client = testDb.client;
			await client.query('delete from change_log where seq > $1', [backup.seq]);
			await client.query("select setval('change_log_seq_seq', $1, $2)", [
				backup.sequence.last_value,
				backup.sequence.is_called
			]);
			await client.query(RESTORE_NUMBER_SQL);
		},
		async resetLog() {
			const client = testDb.client;
			await client.query('delete from change_log');
			await client.query("select setval('change_log_seq_seq', 1, false)");
			await client.query('delete from sync_meta');
		},
		dataDir: () => testDb.client.dumpDataDir('none'),
		async sql<Row>(text: string, params: unknown[] = []) {
			return (await testDb.client.query<Row>(text, params)).rows;
		},
		async close() {
			for (const store of stores) store.close();
			undoRedirect();
			await google.close();
			await testDb.close();
		}
	};
}
