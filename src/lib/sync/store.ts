import { liveQuery, type PromiseExtended } from 'dexie';
import { readable, writable, type Readable } from 'svelte/store';
import { nextClock } from './clock.js';
import {
	DATABASE_NAME,
	DELETED,
	DeviceDb,
	inOutbox,
	type RecordType,
	type StoredChange,
	type StoredRecord
} from './database.js';
import { own, put, type RecordFields } from './merge.js';
import { syncRounds } from './rounds.js';
import type { SyncDeps } from './sync.js';
import { newId } from './uuid.js';
import { version } from '../version.js';

export type { RecordType, StartingRecord } from './database.js';
export { ChangeLogChanged, ServerUnreachable, SyncError } from './sync.js';

export type Shown = { id: string; deleted?: boolean } & Record<string, unknown>;

export type ReadRecords = (recordType: string) => Promise<Shown[]>;

export type Query<T> = (read: ReadRecords) => Promise<T>;

export interface SafetyRule {
	(records: Shown[], clockOf: ClockOf, read: ReadRecords): Shown[] | Promise<Shown[]>;
	usesOwnRecordsOnly?: true;
}

export function ownRecordsRule(rule: (records: Shown[], clockOf: ClockOf) => Shown[]): SafetyRule {
	const own: SafetyRule = (records, clockOf) => rule(records, clockOf);
	own.usesOwnRecordsOnly = true;
	return own;
}

export type ClockOf = (id: string, field: string) => string | undefined;

export interface RecordKey {
	recordType: string;
	id: string;
}

export interface RecordWrite extends RecordKey {
	fields: Record<string, unknown>;
}

export interface StoreOptions {
	name?: string;
	recordTypes: RecordType[];
	fetch?: SyncDeps['fetch'];
	syncUrl?: string;
	appVersion?: string;
	schemaVersion?: number;
	now?: () => number;
	indexedDB?: IDBFactory;
	IDBKeyRange?: typeof IDBKeyRange;
	safetyRules?: Record<string, SafetyRule>;
}

export interface Store {
	readonly deviceId: string;
	write(recordType: string, id: string, fields: Record<string, unknown>): Promise<void>;
	writeMany(writes: readonly RecordWrite[], removed?: readonly RecordKey[]): Promise<void>;
	remove(recordType: string, id: string): Promise<void>;
	removeMany(records: readonly RecordKey[]): Promise<void>;
	read(recordType: string): Promise<Shown[]>;
	live(recordType: string): Readable<Shown[] | undefined>;
	snapshot<T>(query: Query<T>): Promise<T>;
	watch<T>(query: Query<T>): Readable<T | undefined>;
	sync(): Promise<void>;
	readonly progress: Readable<SyncProgress>;
	readonly pulling: Readable<number | undefined>;
	close(): void;
}

export interface SyncProgress {
	waiting: number;
	lastSyncedAt: number | undefined;
}

export async function openStore(options: StoreOptions): Promise<Store> {
	const db = new DeviceDb({
		name: options.name ?? DATABASE_NAME,
		recordTypes: options.recordTypes,
		schemaVersion: options.schemaVersion ?? 1,
		indexedDB: options.indexedDB,
		IDBKeyRange: options.IDBKeyRange
	});
	const now = options.now ?? Date.now;
	const deviceId = await db.deviceId();
	await db.rebuildIfStale(options.appVersion ?? version);

	function knownFields(recordType: string): ReadonlySet<string> {
		const fields = db.fieldsOf(recordType);
		if (!fields) throw new Error(`Unknown record type ${recordType}`);
		return fields;
	}

	function assertKnownType(recordType: string): void {
		knownFields(recordType);
	}

	function assertKnownFields({ recordType, fields }: RecordWrite): void {
		const known = knownFields(recordType);
		for (const [field, value] of Object.entries(fields)) {
			const undelete = field === DELETED && value === false;
			if (!known.has(field) && !undelete) {
				throw new Error(`Unknown field ${field} of ${recordType}`);
			}
		}
	}

	async function writeMany(writes: readonly RecordWrite[], removed: readonly RecordKey[] = []) {
		writes.forEach(assertKnownFields);
		removed.forEach(({ recordType }) => assertKnownType(recordType));
		const removals = removed.map(({ recordType, id }) => ({
			recordType,
			id,
			fields: { [DELETED]: true }
		}));
		await addChanges([...removals, ...writes]);
	}

	const removeMany = (records: readonly RecordKey[]) => writeMany([], records);

	async function addChanges(writes: readonly RecordWrite[]) {
		await db.transaction('rw', db.tables, async () => {
			let clock = await db.getMeta('clock');
			const made: StoredChange[] = [];
			const pending = new Map<string, RecordFields>();
			for (const { recordType, id, fields } of writes) {
				const key = JSON.stringify([recordType, id]);
				let stored = pending.get(key);
				if (!stored) {
					stored = { ...(await db.records(recordType).get(id))?.fields };
					pending.set(key, stored);
				}
				for (const [field, given] of Object.entries(fields)) {
					const value = typeof given === 'object' ? structuredClone(given) : given;
					if (unchanged(stored, field, value)) continue;
					clock = nextClock(clock, now(), deviceId);
					put(stored, field, { value, clock });
					made.push(
						inOutbox({
							changeId: newId(),
							deviceId,
							recordType,
							recordId: id,
							field,
							value,
							clock
						})
					);
				}
			}
			if (!made.length) return;
			await db.changes.bulkAdd(made);
			await db.applyChanges(made);
		});
	}

	const shownOf = new WeakMap<StoredRecord, Shown>();
	const ruledOf = new WeakMap<StoredRecord[], Shown[]>();

	function show(row: StoredRecord): Shown {
		const known = shownOf.get(row);
		if (known) return known;
		const record: Shown = { id: row.id };
		for (const [field, { value }] of Object.entries(row.fields)) {
			put(record, field, frozen(value));
		}
		shownOf.set(row, Object.freeze(record));
		return record;
	}

	const reachedByRules = new Map<string, Set<string>>();

	function noteReached(reading: readonly string[], recordType: string) {
		for (const type of reading) {
			reachedByRules.set(type, (reachedByRules.get(type) ?? new Set()).add(recordType));
		}
	}

	function readerOf(
		loaded: Map<string, StoredRecord[]>,
		askFor: (recordType: string) => Promise<StoredRecord[]>
	): ReadRecords {
		async function read(recordType: string, reading: readonly string[]): Promise<Shown[]> {
			assertKnownType(recordType);
			const chain = [...reading, recordType];
			if (reading.includes(recordType)) {
				throw new Error(`Safety rules read in a circle: ${chain.join(' → ')}`);
			}
			noteReached(reading, recordType);
			const rows = loaded.get(recordType) ?? (await askFor(recordType));
			const ruled = ruledOf.get(rows);
			if (ruled) return [...ruled];
			const rule = own(options.safetyRules ?? {}, recordType);
			const shown = rows.map(show);
			const kept = rule
				? await rule(
						shown.map((record) => ({ ...record })),
						clocksIn(rows),
						(other) => read(other, chain)
					)
				: shown;
			const left = kept.filter((record) => own(record, DELETED) !== true);
			if (rule?.usesOwnRecordsOnly) ruledOf.set(rows, left.map(Object.freeze) as Shown[]);
			return left;
		}
		return (recordType) => read(recordType, []);
	}

	function attempt<T>(
		query: Query<T>,
		types: Set<string>,
		loaded: Map<string, StoredRecord[]>
	): Promise<{ answer: T } | undefined> {
		return new Promise((resolve, reject) => {
			const askFor = (recordType: string) => {
				types.add(recordType);
				reachedByRules.get(recordType)?.forEach((reached) => types.add(reached));
				resolve(undefined);
				return new Promise<never>(() => {});
			};
			query(readerOf(loaded, askFor)).then((answer) => resolve({ answer }), reject);
		});
	}

	function runInOneState<T>(query: Query<T>, types = new Set<string>()): PromiseExtended<T> {
		return db
			.recordsOf([...types])
			.then((loaded) => attempt(query, types, loaded))
			.then((done) => (done ? done.answer : runInOneState(query, types)));
	}

	const snapshot = async <T>(query: Query<T>): Promise<T> => runInOneState(query);

	const watch = <T>(query: Query<T>): Readable<T | undefined> =>
		readable<T | undefined>(undefined, (set) => {
			const types = new Set<string>();
			const subscription = liveQuery(() => runInOneState(query, types)).subscribe({ next: set });
			return () => subscription.unsubscribe();
		});

	const pulling = writable<number | undefined>(undefined);

	return {
		deviceId,
		write: (recordType, id, fields) => writeMany([{ recordType, id, fields }]),
		writeMany,
		remove: (recordType, id) => removeMany([{ recordType, id }]),
		removeMany,
		read: (recordType) => snapshot((read) => read(recordType)),
		live: (recordType) => watch((read) => read(recordType)),
		snapshot,
		watch,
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

function frozen<T>(value: T): T {
	if (typeof value !== 'object' || value === null || Object.isFrozen(value)) return value;
	Object.values(value).forEach(frozen);
	return Object.freeze(value);
}

function clocksIn(rows: readonly StoredRecord[]): ClockOf {
	const byId = new Map(rows.map((row) => [row.id, row.fields]));
	return (id, field) => {
		const fields = byId.get(id);
		return fields && own(fields, field)?.clock;
	};
}

function unchanged(stored: RecordFields, field: string, value: unknown): boolean {
	const before = own(stored, field);
	if (field === DELETED) return (before?.value ?? false) === value;
	return before !== undefined && sameValue(before.value, value);
}

function sameValue(a: unknown, b: unknown): boolean {
	if (Array.isArray(a) && Array.isArray(b)) {
		return a.length === b.length && a.every((item, index) => sameValue(item, b[index]));
	}
	if (isPlainObject(a) && isPlainObject(b)) {
		const keys = Object.keys(a);
		return (
			keys.length === Object.keys(b).length &&
			keys.every((key) => Object.hasOwn(b, key) && sameValue(a[key], b[key]))
		);
	}
	return Object.is(a, b);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}
