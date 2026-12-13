// Tests only. Devices and one server in one process: each Device is a real store on its
// own in-memory IndexedDB (fake-indexeddb), and the server is the real /api/sync handler
// on PGlite with a real Better Auth sign-in through the fake Google. The Devices reach
// the server through an injected `fetch`, with no network.
//
// Use one world per test file (`beforeAll`, since PGlite takes a while to start) and new
// Devices in each test. The change log is shared by all tests of a file, so give each test
// its own record ids and don't count every record.
import { Dexie } from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import {
	signInOverHttp,
	startFakeGoogle,
	type FakeGoogle
} from '../../../e2e/fake-google/server.js';
import { createAuth, type Auth } from '../server/auth/auth.js';
import { redirectGoogleApis } from '../server/auth/google.js';
import { createTestDb, type TestDb } from '../server/db/pglite.js';
import { createSyncHandler } from '../server/sync/sync.js';
import type { SyncRequest, SyncResponse } from '../sync/protocol.js';
import { openStore, type RecordType, type Store, type StoreOptions } from '../sync/store.js';

// Each Device gets its own IndexedDB below. Dexie's live queries also need a global one,
// or they never run: Node has none, a browser always has one.
Dexie.dependencies.indexedDB ??= new IDBFactory();
Dexie.dependencies.IDBKeyRange ??= IDBKeyRange;

export const ORIGIN = 'http://localhost';
export const OWNER_EMAIL = 'owner@example.com';

export type Fetch = (input: string, init?: RequestInit) => Promise<Response>;

export interface DeviceOptions {
	/** The record types the Device registers. Defaults to the world's. */
	recordTypes?: RecordType[];
	/** How the Device reaches the server. Defaults to the Owner, signed in. */
	fetch?: Fetch;
	/** The Device's wall clock, in ms. Defaults to the real one. */
	now?: StoreOptions['now'];
	/** The app version the Device runs. Defaults to the store's. */
	appVersion?: StoreOptions['appVersion'];
	/** The Dexie schema version. Defaults to the store's. */
	schemaVersion?: StoreOptions['schemaVersion'];
}

export interface SyncWorld {
	/** A new Device with an empty store. */
	device(options?: DeviceOptions): Promise<Store>;
	/**
	 * The same Device after an app update: closes `device` and opens its IndexedDB again
	 * with `options` (for example more record types and a new app version).
	 */
	update(device: Store, options?: DeviceOptions): Promise<Store>;
	/** Signs `email` in and returns the cookie header of its Auth Session. */
	signIn(email: string): Promise<string>;
	/**
	 * A `fetch` that sends requests to the sync handler with `cookie`.
	 * `allowedEmail` sets ALLOWED_EMAIL for these requests (default: the Owner's).
	 */
	fetchAs(cookie: string, options?: { allowedEmail?: string }): Fetch;
	/** The Owner's Auth Session cookie. */
	ownerCookie: string;
	/** A `fetch` as the Owner, signed in: the default of `device()`. */
	ownerFetch: Fetch;
	close(): Promise<void>;
}

/** One request to the server and its answer, as JSON. */
export interface Exchange {
	request: SyncRequest;
	status: number;
	response: SyncResponse | undefined;
}

/**
 * Wraps `fetch` so the test can see what a Device sent and got back.
 * Returns the wrapped fetch and the list it adds each exchange to.
 */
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
	options: { recordTypes?: RecordType[] } = {}
): Promise<SyncWorld> {
	const google: FakeGoogle = await startFakeGoogle();
	const undoRedirect = redirectGoogleApis(google.url);
	const testDb: TestDb = await createTestDb();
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
			schemaVersion: deviceOptions.schemaVersion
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

	function fetchAs(cookie: string, { allowedEmail = OWNER_EMAIL } = {}): Fetch {
		const handle = createSyncHandler({ db: testDb.db, auth, allowedEmail });
		return async (input, init = {}) => {
			const url = new URL(input, ORIGIN);
			// Like the app's router: only POST /api/sync reaches the sync handler.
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
		// Every Device has its own IndexedDB, with the database name the app uses.
		device: (deviceOptions = {}) => open(new IDBFactory(), deviceOptions),
		async update(device, deviceOptions = {}) {
			const indexedDB = databases.get(device);
			if (!indexedDB) throw new Error('Not a Device of this world');
			device.close();
			return open(indexedDB, deviceOptions);
		},
		async close() {
			for (const store of stores) store.close();
			undoRedirect();
			await google.close();
			await testDb.close();
		}
	};
}
