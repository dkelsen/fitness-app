import { Dexie, type Collection, type PromiseExtended, type Table } from 'dexie';
import { CLOCK_PATTERN, formatClock, laterClock } from './clock.js';
import { merge, own, put, type FieldChange, type RecordFields, type State } from './merge.js';
import type { Change } from './protocol.js';
import { RowCache } from './row-cache.js';
import { newId } from './uuid.js';

export interface StoredChange extends Change {
	seq?: number;
	outbox?: 1;
}

export interface StoredRecord {
	id: string;
	fields: RecordFields;
}

export interface Meta {
	deviceId: string;
	lastSeq: number;
	clock: string;
	restoreNumber: number;
	changeLogId: string;
	lastSyncedAt: number;
	appVersion: string;
	schemaVersion: number;
}

export const DELETED = 'deleted';
export const DATABASE_NAME = 'fitally';
export const CHANGES_TABLE = 'changes';

export interface RecordType {
	name: string;
	fields: string[];
	starting?: StartingRecord[];
}

export interface StartingRecord {
	id: string;
	fields: Record<string, unknown>;
	deleted?: true;
}

const STARTING_CLOCK = formatClock(0, 0, '00000000-0000-0000-0000-000000000000');

export interface DatabaseOptions {
	name: string;
	recordTypes: RecordType[];
	schemaVersion: number;
	indexedDB?: IDBFactory;
	IDBKeyRange?: typeof IDBKeyRange;
}

export function inOutbox(change: Change): StoredChange {
	return { ...change, outbox: 1 };
}

function registry(recordTypes: RecordType[]): Map<string, ReadonlySet<string>> {
	const types = new Map<string, ReadonlySet<string>>();
	for (const type of recordTypes) {
		if (types.has(type.name)) throw new Error(`Record type ${type.name} is registered twice`);
		for (const field of type.fields) {
			if (field === 'id' || field === DELETED)
				throw new Error(`Record type ${type.name} can't have a field named ${field}`);
		}
		const fields = new Set(type.fields);
		for (const record of type.starting ?? []) {
			for (const field of Object.keys(record.fields)) {
				if (!fields.has(field))
					throw new Error(
						`Starting record ${record.id} of ${type.name} has an unknown field ${field}`
					);
			}
		}
		types.set(type.name, fields);
	}
	return types;
}

function startingRow({ id, fields, deleted }: StartingRecord): StoredRecord {
	const row: StoredRecord = { id, fields: {} };
	for (const [field, value] of Object.entries(deleted ? { ...fields, [DELETED]: true } : fields)) {
		put(row.fields, field, { value, clock: STARTING_CLOCK });
	}
	return row;
}

export class DeviceDb extends Dexie {
	changes!: Table<StoredChange, string>;
	meta!: Table<{ key: string; value: unknown }, string>;
	private readonly cache = new RowCache();
	private readonly types: Map<string, ReadonlySet<string>>;
	private readonly recordTypes: RecordType[];

	constructor({ name, recordTypes, schemaVersion, indexedDB, IDBKeyRange }: DatabaseOptions) {
		super(name, indexedDB ? { indexedDB, IDBKeyRange } : undefined);
		this.types = registry(recordTypes);
		this.recordTypes = recordTypes;
		const tables: Record<string, string> = {
			[CHANGES_TABLE]: 'changeId, seq, outbox',
			meta: 'key'
		};
		for (const type of recordTypes) tables[recordTableName(type.name)] = 'id';
		this.version(schemaVersion).stores(tables);
	}

	records(recordType: string): Pick<Table<StoredRecord, string>, 'get' | 'toArray'> {
		return this.rows(recordType);
	}

	private rows(recordType: string): Table<StoredRecord, string> {
		return this.table(recordTableName(recordType));
	}

	recordsOf(recordTypes: readonly string[]): PromiseExtended<Map<string, StoredRecord[]>> {
		if (!recordTypes.length) return Dexie.Promise.resolve(new Map<string, StoredRecord[]>());
		const tables = recordTypes.map((name) => this.rows(name));
		return this.transaction('r', [this.meta, ...tables], () =>
			this.meta
				.bulkGet(recordTypes.map(revisionKey))
				.then((revisions) =>
					Dexie.Promise.all(
						recordTypes.map((name, at) =>
							this.rowsAt(name, revisions[at]?.value as string | undefined)
						)
					)
				)
		).then((rows) => new Map(recordTypes.map((name, at) => [name, rows[at]])));
	}

	private rowsAt(
		recordType: string,
		revision: string | undefined
	): PromiseExtended<StoredRecord[]> {
		const kept = this.cache.find(recordType, revision);
		if (kept) return Dexie.Promise.resolve(kept);
		return this.records(recordType)
			.toArray()
			.then((rows) => {
				this.cache.keep(recordType, revision, rows);
				return rows;
			});
	}

	private async noteWritten(recordType: string, rows: StoredRecord[]): Promise<void> {
		const key = revisionKey(recordType);
		const before = (await this.meta.get(key))?.value as string | undefined;
		const after = newId();
		Dexie.currentTransaction.on('complete', () =>
			this.cache.follow({ recordType, before, after, rows })
		);
		await this.meta.put({ key, value: after });
	}

	fieldsOf(recordType: string): ReadonlySet<string> | undefined {
		return this.types.get(recordType);
	}

	outbox(): Collection<StoredChange, string> {
		return this.changes.where('outbox').equals(1);
	}

	async getMeta<K extends keyof Meta>(key: K): Promise<Meta[K] | undefined> {
		return (await this.meta.get(key))?.value as Meta[K] | undefined;
	}

	async setMeta<K extends keyof Meta>(key: K, value: Meta[K]): Promise<void> {
		await this.meta.put({ key, value });
	}

	async deviceId(): Promise<string> {
		return this.transaction('rw', this.meta, async () => {
			const existing = await this.getMeta('deviceId');
			if (existing) return existing;
			const made = newId();
			await this.setMeta('deviceId', made);
			return made;
		});
	}

	async rebuildIfStale(appVersion: string): Promise<void> {
		await this.transaction('rw', this.tables, async () => {
			const builtWith = [await this.getMeta('appVersion'), await this.getMeta('schemaVersion')];
			if (builtWith[0] === appVersion && builtWith[1] === this.verno) return;
			await this.rebuildFrom(await this.changes.toArray());
			await this.setMeta('appVersion', appVersion);
			await this.setMeta('schemaVersion', this.verno);
		});
	}

	async rebuildFrom(changes: StoredChange[]): Promise<void> {
		await this.changes.clear();
		await this.changes.bulkAdd(changes);
		for (const type of this.recordTypes) {
			await this.rows(type.name).clear();
			await this.rows(type.name).bulkAdd((type.starting ?? []).map(startingRow));
			await this.meta.put({ key: revisionKey(type.name), value: newId() });
		}
		await this.applyChanges(changes);
	}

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
			await this.rows(recordType).bulkPut(rows);
			await this.noteWritten(recordType, rows);
		}
		let clock = await this.getMeta('clock');
		for (const change of changes) clock = laterClock(clock, change.clock);
		if (clock !== undefined) await this.setMeta('clock', clock);
	}
}

const RECORD_TABLE = 'record_';

function revisionKey(recordType: string): string {
	return `revision:${recordType}`;
}

function recordTableName(recordType: string): string {
	return `${RECORD_TABLE}${recordType}`;
}

export function isRecordTable(table: string): boolean {
	return table.startsWith(RECORD_TABLE);
}
