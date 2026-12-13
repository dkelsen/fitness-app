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
import { Dexie, type Table } from 'dexie';
import { laterClock } from './clock.js';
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
	/** When the last sync ended, in ms. */
	lastSyncedAt: number;
}

/** A record type: its name and the fields a page may write. */
export interface RecordType {
	name: string;
	fields: string[];
}

export interface DatabaseOptions {
	/** The IndexedDB database name. */
	name: string;
	recordTypes: RecordType[];
	/** For tests: an IndexedDB other than the browser's. */
	indexedDB?: IDBFactory;
	IDBKeyRange?: typeof IDBKeyRange;
}

export class DeviceDb extends Dexie {
	changes!: Table<StoredChange, string>;
	meta!: Table<{ key: keyof Meta; value: unknown }, string>;
	private readonly types: Set<string>;

	constructor({ name, recordTypes, indexedDB, IDBKeyRange }: DatabaseOptions) {
		super(name, indexedDB ? { indexedDB, IDBKeyRange } : undefined);
		this.types = new Set(recordTypes.map((type) => type.name));
		const tables: Record<string, string> = { changes: 'changeId, seq, outbox', meta: 'key' };
		for (const type of recordTypes) tables[recordTableName(type.name)] = 'id';
		this.version(1).stores(tables);
	}

	/** The table of a registered record type. */
	records(recordType: string): Table<StoredRecord, string> {
		return this.table(recordTableName(recordType));
	}

	/** The tables a transaction that applies changes needs. */
	allTables(): Table[] {
		return this.tables;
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
	 * Merges `changes` into the record tables and moves the clock past theirs.
	 * Call it inside a transaction on all tables. Changes of a record type this Device
	 * doesn't register stay in `changes` only.
	 */
	async applyChanges(changes: FieldChange[]): Promise<void> {
		const known = changes.filter((change) => this.types.has(change.recordType));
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
