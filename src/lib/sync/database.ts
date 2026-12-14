// The Device's IndexedDB database (through Dexie), and the steps that change it.
//
// Tables:
// - `changes`: the Device's full copy of the change log. A change with no `seq` yet is in
//   the outbox: the server may not have it.
// - one table per registered record type: the current value and clock of each field, so
//   a new change merges without a replay. Deleted records stay, with `deleted = true`.
// - `meta`: one row per setting (see `Meta`).
//
// The record tables can always be built again from `changes`.
import { Dexie, type Collection, type Table } from 'dexie';
import { CLOCK_PATTERN, laterClock } from './clock.js';
import { merge, own, put, type FieldChange, type RecordFields, type State } from './merge.js';
import type { Change } from './protocol.js';
import { newId } from './uuid.js';

/** A change as the Device keeps it. */
export interface StoredChange extends Change {
	/** Set when the server has the change. A change with no `seq` is in the outbox. */
	seq?: number;
	/** 1 while the change is in the outbox, absent after. Indexed, to find the outbox fast. */
	outbox?: 1;
}

/** A row of a record table. */
export interface StoredRecord {
	id: string;
	fields: RecordFields;
}

/** The settings kept in `meta`. */
export interface Meta {
	/** This Device's id, made once, when the database is first opened. */
	deviceId: string;
	/** The last `seq` pulled from the server. 0 before the first sync. */
	lastSeq: number;
	/** The largest clock this Device has seen or made. */
	clock: string;
	/** The server's restore number at the last sync. A new one means a backup restore. */
	restoreNumber: number;
	/** The server's change log ID at the last sync. A new one means the log started again empty. */
	changeLogId: string;
	/** When the last sync ended, in ms. */
	lastSyncedAt: number;
	/** The app version the record tables were built with. */
	appVersion: string;
	/** The Dexie schema version the record tables were built with. */
	schemaVersion: number;
}

/** The field a delete sets: the change `deleted = true`. Every record type has it. */
export const DELETED = 'deleted';

/** A record type: its name and the fields a page may write. */
export interface RecordType {
	name: string;
	fields: string[];
}

export interface DatabaseOptions {
	/** The IndexedDB database name. */
	name: string;
	recordTypes: RecordType[];
	/** The Dexie schema version. Raise it when a record type is added. */
	schemaVersion: number;
	/** For tests: an IndexedDB other than the browser's. */
	indexedDB?: IDBFactory;
	IDBKeyRange?: typeof IDBKeyRange;
}

/** The change as it waits in the outbox. */
export function inOutbox(change: Change): StoredChange {
	return { ...change, outbox: 1 };
}

/**
 * The fields a page may write, by record type name. Throws on a record type registered
 * twice, or with a field named `id` or `deleted`.
 */
function registry(recordTypes: RecordType[]): Map<string, ReadonlySet<string>> {
	const types = new Map<string, ReadonlySet<string>>();
	for (const type of recordTypes) {
		if (types.has(type.name)) throw new Error(`Record type ${type.name} is registered twice`);
		for (const field of type.fields) {
			if (field === 'id' || field === DELETED)
				throw new Error(`Record type ${type.name} can't have a field named ${field}`);
		}
		types.set(type.name, new Set(type.fields));
	}
	return types;
}

export class DeviceDb extends Dexie {
	changes!: Table<StoredChange, string>;
	meta!: Table<{ key: keyof Meta; value: unknown }, string>;
	/** The fields a page may write, of each registered record type. */
	private readonly types: Map<string, ReadonlySet<string>>;

	/** Throws on a record type that can't be registered (see `registry`). */
	constructor({ name, recordTypes, schemaVersion, indexedDB, IDBKeyRange }: DatabaseOptions) {
		super(name, indexedDB ? { indexedDB, IDBKeyRange } : undefined);
		this.types = registry(recordTypes);
		const tables: Record<string, string> = { changes: 'changeId, seq, outbox', meta: 'key' };
		for (const type of recordTypes) tables[recordTableName(type.name)] = 'id';
		this.version(schemaVersion).stores(tables);
	}

	/** The table of a registered record type. */
	records(recordType: string): Table<StoredRecord, string> {
		return this.table(recordTableName(recordType));
	}

	/** The fields a page may write of `recordType`, or undefined when it isn't registered. */
	fieldsOf(recordType: string): ReadonlySet<string> | undefined {
		return this.types.get(recordType);
	}

	/** The changes in the outbox: the server may not have them yet. */
	outbox(): Collection<StoredChange, string> {
		return this.changes.where('outbox').equals(1);
	}

	async getMeta<K extends keyof Meta>(key: K): Promise<Meta[K] | undefined> {
		return (await this.meta.get(key))?.value as Meta[K] | undefined;
	}

	async setMeta<K extends keyof Meta>(key: K, value: Meta[K]): Promise<void> {
		await this.meta.put({ key, value });
	}

	/** This Device's id. Made on the first call, then kept. */
	async deviceId(): Promise<string> {
		return this.transaction('rw', this.meta, async () => {
			const existing = await this.getMeta('deviceId');
			if (existing) return existing;
			const made = newId();
			await this.setMeta('deviceId', made);
			return made;
		});
	}

	/**
	 * Builds the record tables again from `changes` when they were built by another app
	 * version or schema version. An update may know record types and fields the old app
	 * left out, and a fix to the merge repairs the tables this way.
	 */
	async rebuildIfStale(appVersion: string): Promise<void> {
		await this.transaction('rw', this.tables, async () => {
			const builtWith = [await this.getMeta('appVersion'), await this.getMeta('schemaVersion')];
			if (builtWith[0] === appVersion && builtWith[1] === this.verno) return;
			await this.rebuildFrom(await this.changes.toArray());
			await this.setMeta('appVersion', appVersion);
			await this.setMeta('schemaVersion', this.verno);
		});
	}

	/**
	 * Makes `changes` the whole log of this Device, and builds the record tables from it:
	 * every other change and record is deleted. Call it inside a transaction on all tables.
	 */
	async rebuildFrom(changes: StoredChange[]): Promise<void> {
		await this.changes.clear();
		await this.changes.bulkAdd(changes);
		for (const type of this.types.keys()) await this.records(type).clear();
		await this.applyChanges(changes);
	}

	/**
	 * Merges `changes` into the record tables and moves the clock past theirs.
	 * Call it inside a transaction on all tables. Changes of a record type or field this
	 * Device doesn't register stay in `changes` only, and so do changes whose clock is not
	 * well formed: such a clock could win every field, or stop the clock from moving on.
	 */
	async applyChanges(all: FieldChange[]): Promise<void> {
		const changes = all.filter((change) => CLOCK_PATTERN.test(change.clock));
		const known = changes.filter((change) => {
			const fields = this.types.get(change.recordType);
			return fields !== undefined && (change.field === DELETED || fields.has(change.field));
		});
		const state: State = {};
		for (const change of known) {
			const ids = own(state, change.recordType) ?? {};
			put(state, change.recordType, ids);
			if (own(ids, change.recordId)) continue;
			const stored = await this.records(change.recordType).get(change.recordId);
			put(ids, change.recordId, stored?.fields ?? {});
		}
		const merged = merge(state, known);
		for (const [recordType, records] of Object.entries(merged)) {
			const rows = Object.entries(records).map(([id, fields]) => ({ id, fields }));
			await this.records(recordType).bulkPut(rows);
		}
		let clock = await this.getMeta('clock');
		for (const change of changes) clock = laterClock(clock, change.clock);
		if (clock !== undefined) await this.setMeta('clock', clock);
	}
}

function recordTableName(recordType: string): string {
	return `record_${recordType}`;
}
