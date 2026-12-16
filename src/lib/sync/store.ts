// The Device store: the one API pages use to write and read data (ADR 0001).
//
// Every write goes, in one transaction, to the change log (as outbox changes) and to the
// record tables. Reads come from the record tables. `sync()` exchanges changes with the
// server.
import { liveQuery } from 'dexie';
import { readable, writable, type Readable } from 'svelte/store';
import { nextClock } from './clock.js';
import { DELETED, DeviceDb, inOutbox, type RecordType, type StoredChange } from './database.js';
import { own, put } from './merge.js';
import { syncRounds } from './rounds.js';
import type { SyncDeps } from './sync.js';
import { newId } from './uuid.js';
import { version } from '../version.js';

export type { RecordType, StartingRecord } from './database.js';
export { ChangeLogChanged, ServerUnreachable, SyncError } from './sync.js';

/** A record as pages see it: its id and the current value of each field. */
export type Shown = { id: string; deleted?: boolean } & Record<string, unknown>;

/**
 * A safety rule (ADR 0001): it gets the records of one type and returns what pages see. It
 * changes only what is shown: its result is never stored or written to the log. It gets the
 * deleted records too (`deleted: true`), so it can keep one, for example as Archived when
 * something refers to it. A record it returns with `deleted: true` is not shown.
 *
 * `clockOf(id, field)` is the clock of the change that set that field of record `id` (the
 * lowest clock for a starting value), or undefined when no change set it. So a rule can tell
 * which of two values was set later. Pages never see clocks.
 */
export type SafetyRule = (records: Shown[], clockOf: ClockOf) => Shown[];

/** The clock of the change that set `field` of the record `id`, for a safety rule. */
export type ClockOf = (id: string, field: string) => string | undefined;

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
	/**
	 * Sets `fields` of the record `id`. Makes one change per field. Besides the record type's
	 * fields, it takes `deleted: false`, which undeletes the record; the log keeps the delete
	 * and the undelete. Use `remove` to delete.
	 */
	write(recordType: string, id: string, fields: Record<string, unknown>): Promise<void>;
	/** Deletes the record `id`: the change `deleted = true`. */
	remove(recordType: string, id: string): Promise<void>;
	/**
	 * The records of `recordType` that are not deleted, in id order, with its safety rule
	 * applied. The rule also gets the deleted ones, and the deleted ones it keeps are shown.
	 */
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

export async function openStore(options: StoreOptions): Promise<Store> {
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

	/** The fields a page may write of `recordType`. Throws when it isn't registered. */
	function knownFields(recordType: string): ReadonlySet<string> {
		const fields = db.fieldsOf(recordType);
		if (!fields) throw new Error(`Unknown record type ${recordType}`);
		return fields;
	}

	function assertKnownType(recordType: string): void {
		knownFields(recordType);
	}

	async function write(recordType: string, id: string, fields: Record<string, unknown>) {
		const known = knownFields(recordType);
		for (const [field, value] of Object.entries(fields)) {
			// `deleted = false` undeletes (Restore). Deleting goes through `remove`.
			const undelete = field === DELETED && value === false;
			if (!known.has(field) && !undelete) {
				throw new Error(`Unknown field ${field} of ${recordType}`);
			}
		}
		await addChanges(recordType, id, fields);
	}

	async function remove(recordType: string, id: string) {
		assertKnownType(recordType);
		await addChanges(recordType, id, { [DELETED]: true });
	}

	/** In one transaction: one outbox change per field, merged into the record table. */
	async function addChanges(recordType: string, id: string, fields: Record<string, unknown>) {
		await db.transaction('rw', db.tables, async () => {
			let clock = await db.getMeta('clock');
			const made: StoredChange[] = Object.entries(fields).map(([field, value]) => {
				clock = nextClock(clock, now(), deviceId);
				return inOutbox({
					changeId: newId(),
					deviceId,
					recordType,
					recordId: id,
					field,
					value,
					clock
				});
			});
			await db.changes.bulkAdd(made);
			await db.applyChanges(made);
		});
	}

	async function read(recordType: string): Promise<Shown[]> {
		assertKnownType(recordType);
		const rows = await db.records(recordType).toArray();
		const byId = new Map(rows.map((row) => [row.id, row.fields]));
		const clockOf: ClockOf = (id, field) => {
			const fields = byId.get(id);
			return fields && own(fields, field)?.clock;
		};
		const shown = rows.map(({ id, fields }) => {
			const record: Shown = { id };
			for (const [field, { value }] of Object.entries(fields)) put(record, field, value);
			return record;
		});
		const rule = own(options.safetyRules ?? {}, recordType);
		// The rule gets the deleted records too, and may keep one. The rest stay hidden.
		return (rule ? rule(shown, clockOf) : shown).filter((record) => own(record, DELETED) !== true);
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
				waiting: await db.outbox().count(),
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
