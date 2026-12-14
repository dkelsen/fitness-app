// The Device store: the one API pages use to write and read data (ADR 0001).
//
// Every write goes, in one transaction, to the change log (as outbox changes) and to the
// record tables. Reads come from the record tables. `sync()` exchanges changes with the
// server.
import { liveQuery } from 'dexie';
import { readable, writable, type Readable } from 'svelte/store';
import { nextClock } from './clock.js';
import { DeviceDb, type RecordType, type StoredChange } from './database.js';
import { own, put } from './merge.js';
import { syncRounds } from './rounds.js';
import type { SyncDeps } from './sync.js';
import { newId } from './uuid.js';
import { version } from '../version.js';

export type { RecordType } from './database.js';
export { LogChanged, ServerUnreachable, SyncError } from './sync.js';

/** A record as pages see it: its id and the current value of each field. */
export type Shown = { id: string; deleted?: boolean } & Record<string, unknown>;

/**
 * A safety rule (ADR 0001): it gets the current records of one type and returns what pages
 * see. It changes only what is shown: its result is never stored or written to the log.
 */
export type SafetyRule = (records: Shown[]) => Shown[];

export interface StoreOptions {
	/** The IndexedDB database name. Default `fitally`. */
	name?: string;
	/** The record types this app version knows. */
	recordTypes: RecordType[];
	/** How to reach the server. Default: the browser's `fetch`. */
	fetch?: SyncDeps['fetch'];
	/** The sync endpoint. Default `/api/sync`. */
	syncUrl?: string;
	/** The app version. Default: the version the app was built with. */
	appVersion?: string;
	/** The Dexie schema version. Raise it when a record type or field is added. Default 1. */
	schemaVersion?: number;
	/** The wall clock, in ms. Default `Date.now`. */
	now?: () => number;
	/** For tests: an IndexedDB other than the browser's. */
	indexedDB?: IDBFactory;
	IDBKeyRange?: typeof IDBKeyRange;
	/** The safety rule of each record type, by record type name. */
	safetyRules?: Record<string, SafetyRule>;
}

export interface Store {
	/** This Device's id: made when the store first opens, then kept. */
	readonly deviceId: string;
	/** Sets `fields` of the record `id`. Makes one change per field. */
	write(recordType: string, id: string, fields: Record<string, unknown>): Promise<void>;
	/** Deletes the record `id`: the change `deleted = true`. */
	remove(recordType: string, id: string): Promise<void>;
	/** The records of `recordType` that are not deleted, in id order, with its safety rule applied. */
	read(recordType: string): Promise<Shown[]>;
	/** `read(recordType)` as a Svelte store that updates when the records change. */
	live(recordType: string): Readable<Shown[] | undefined>;
	/** Syncs with the server, in rounds, until nothing is left to send or pull. See `syncRounds`. */
	sync(): Promise<void>;
	/** The changes waiting to be sent, and when the last sync ended. Updates by itself. */
	readonly progress: Readable<SyncProgress>;
	/**
	 * While a sync runs, the number of changes it has pulled so far (0 at its start), so a
	 * catch-up can show its progress. Undefined when no sync runs.
	 */
	readonly pulling: Readable<number | undefined>;
	close(): void;
}

/** What the Device knows about its sync, from its own data. */
export interface SyncProgress {
	/** How many changes wait in the outbox. */
	waiting: number;
	/** When the last sync ended, in ms. Undefined before the first sync. */
	lastSyncedAt: number | undefined;
}

const DELETED = 'deleted';

export async function openStore(options: StoreOptions): Promise<Store> {
	const types = new Map<string, Set<string>>();
	for (const type of options.recordTypes) {
		if (types.has(type.name)) throw new Error(`Record type ${type.name} is registered twice`);
		for (const field of type.fields) {
			if (field === 'id' || field === DELETED)
				throw new Error(`Record type ${type.name} can't have a field named ${field}`);
		}
		types.set(type.name, new Set(type.fields));
	}
	const db = new DeviceDb({
		name: options.name ?? 'fitally',
		recordTypes: options.recordTypes,
		schemaVersion: options.schemaVersion ?? 1,
		indexedDB: options.indexedDB,
		IDBKeyRange: options.IDBKeyRange
	});
	const now = options.now ?? Date.now;
	const deviceId = await db.deviceId();
	await db.rebuildIfStale(options.appVersion ?? version);

	function fieldsOf(recordType: string): Set<string> {
		const fields = types.get(recordType);
		if (!fields) throw new Error(`Unknown record type ${recordType}`);
		return fields;
	}

	async function write(recordType: string, id: string, fields: Record<string, unknown>) {
		const known = fieldsOf(recordType);
		for (const field of Object.keys(fields)) {
			if (!known.has(field)) throw new Error(`Unknown field ${field} of ${recordType}`);
		}
		await addChanges(recordType, id, fields);
	}

	async function remove(recordType: string, id: string) {
		fieldsOf(recordType);
		await addChanges(recordType, id, { [DELETED]: true });
	}

	/** In one transaction: one outbox change per field, merged into the record table. */
	async function addChanges(recordType: string, id: string, fields: Record<string, unknown>) {
		await db.transaction('rw', db.allTables(), async () => {
			let clock = await db.getMeta('clock');
			const made: StoredChange[] = Object.entries(fields).map(([field, value]) => {
				clock = nextClock(clock, now(), deviceId);
				return {
					changeId: newId(),
					deviceId,
					recordType,
					recordId: id,
					field,
					value,
					clock,
					outbox: 1
				};
			});
			await db.changes.bulkAdd(made);
			await db.applyChanges(made);
		});
	}

	async function read(recordType: string): Promise<Shown[]> {
		fieldsOf(recordType);
		const rows = await db.records(recordType).toArray();
		const shown = rows.map(({ id, fields }) => {
			const record: Shown = { id };
			for (const [field, { value }] of Object.entries(fields)) put(record, field, value);
			return record;
		});
		const current = shown.filter((record) => own(record, DELETED) !== true);
		const rule = own(options.safetyRules ?? {}, recordType);
		return rule ? rule(current) : current;
	}

	const pulling = writable<number | undefined>(undefined);

	return {
		deviceId,
		write,
		remove,
		read,
		live: (recordType) =>
			readable<Shown[] | undefined>(undefined, (set) => {
				const subscription = liveQuery(() => read(recordType)).subscribe({ next: set });
				return () => subscription.unsubscribe();
			}),
		progress: readable<SyncProgress>({ waiting: 0, lastSyncedAt: undefined }, (set) => {
			const query = liveQuery(async () => ({
				waiting: await db.changes.where('outbox').equals(1).count(),
				lastSyncedAt: await db.getMeta('lastSyncedAt')
			}));
			const subscription = query.subscribe({ next: set });
			return () => subscription.unsubscribe();
		}),
		pulling: { subscribe: pulling.subscribe },
		async sync() {
			pulling.set(0);
			try {
				const deps = {
					db,
					fetch: options.fetch ?? fetch,
					url: options.syncUrl ?? '/api/sync',
					now
				};
				await syncRounds(deps, pulling.set);
			} finally {
				pulling.set(undefined);
			}
		},
		close: () => db.close()
	};
}
