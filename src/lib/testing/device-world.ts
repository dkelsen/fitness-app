import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { openStore, type RecordType, type Shown, type Store } from '../sync/store.js';
import type { DataTable } from 'quickpickle';
import {
	autoSync,
	type AutoSyncOptions,
	type SyncingStore,
	type SyncStatus
} from '../sync/auto-sync.js';
import { fakeTimers } from './fake-timers.js';
import { newId } from '../sync/uuid.js';
import {
	createSyncWorld,
	recording,
	type DeviceOptions,
	type Exchange,
	type Fetch,
	type SyncWorld
} from './sync-world.js';

export const EXERCISE_TYPE: RecordType = { name: 'exercise', fields: ['name', 'timed'] };
export const SET_TYPE: RecordType = { name: 'set', fields: ['reps', 'weight'] };
export const PROGRAM_TYPE: RecordType = { name: 'program', fields: ['name'] };
export const ENTRY_TYPE: RecordType = { name: 'entry', fields: ['list', 'position', 'name'] };
export const ROW_FIELDS = Array.from({ length: 10 }, (_, i) => `f${i}`);
export const ROW_TYPE: RecordType = { name: 'row', fields: ROW_FIELDS };
export const RECORD_TYPES = [EXERCISE_TYPE, SET_TYPE, ENTRY_TYPE, ROW_TYPE];

export interface SyncDevice {
	store: Store;
	syncing?: SyncingStore;
	status?: SyncStatus;
	exchanges: Exchange[];
	reach: Fetch;
	now?: number;
	signedIn: boolean;
	failure?: unknown;
}

export interface DeviceWorld {
	server: SyncWorld;
	ownServer?: SyncWorld;
	devices: Record<string, SyncDevice>;
	ids: Map<string, string>;
	aliases: Map<string, string>;
	recordTypes: RecordType[];
	before: unknown;
	seen: unknown[];
	result: unknown;
	[key: string]: unknown;
}

let tick = Date.now();

export const nextId = () => newId(++tick);

let shared: Promise<SyncWorld> | undefined;

export function sharedServer(): Promise<SyncWorld> {
	shared ??= createSyncWorld({ recordTypes: RECORD_TYPES });
	return shared;
}

export async function closeSharedServer() {
	const closing = shared;
	shared = undefined;
	await (await closing)?.close();
}

export async function server(world: DeviceWorld): Promise<SyncWorld> {
	world.server ??= await sharedServer();
	return world.server;
}

export async function newServer(
	world: DeviceWorld,
	options: Parameters<typeof createSyncWorld>[0] = {}
) {
	world.server = world.ownServer = await createSyncWorld({
		recordTypes: RECORD_TYPES,
		...options
	});
	return world.server;
}

export function idOf(world: DeviceWorld, label: string): string {
	world.ids ??= new Map();
	if (!world.ids.has(label)) world.ids.set(label, nextId());
	return world.ids.get(label)!;
}

export function alias(world: DeviceWorld, name: string): string {
	world.aliases ??= new Map();
	if (!world.aliases.has(name)) {
		world.aliases.set(name, `${name} ${crypto.randomUUID().slice(0, 8)}`);
	}
	return world.aliases.get(name)!;
}

export async function deviceOf(
	world: DeviceWorld,
	name: string,
	options: DeviceOptions = {}
): Promise<SyncDevice> {
	world.devices ??= {};
	if (world.devices[name]) return world.devices[name];
	const sync = await server(world);
	const device = { exchanges: [], signedIn: true } as unknown as SyncDevice;
	device.reach = sync.ownerFetch;
	const recorded = recording((input, init) => device.reach(input, init));
	device.exchanges = recorded.exchanges;
	device.store = await sync.device({
		recordTypes: world.recordTypes,
		fetch: recorded.fetch,
		now: () => device.now ?? Date.now(),
		...options
	});
	world.devices[name] = device;
	return device;
}

export async function update(world: DeviceWorld, name: string, options: DeviceOptions) {
	const device = world.devices[name];
	const recorded = recording((input, init) => device.reach(input, init));
	device.exchanges = recorded.exchanges;
	device.store = await world.server.update(device.store, {
		fetch: recorded.fetch,
		now: () => device.now ?? Date.now(),
		...options
	});
}

export function offlineStore(options: {
	recordTypes?: RecordType[];
	indexedDB?: IDBFactory;
	now?: () => number;
	fetch?: Fetch;
}) {
	return openStore({
		indexedDB: options.indexedDB ?? new IDBFactory(),
		IDBKeyRange,
		recordTypes: options.recordTypes ?? RECORD_TYPES,
		fetch: options.fetch ?? (() => Promise.reject(new Error('offline'))),
		now: options.now
	});
}

export const at = (time: string) =>
	time.includes('-') ? Date.parse(time) : Date.parse(`2030-03-17T${time}Z`);

export const listOf = (text: string) =>
	text
		.split(/, | and /)
		.map((item) => item.trim())
		.filter(Boolean);

export function cellValue(cell: string): unknown {
	if (cell === 'yes') return true;
	if (cell === 'no') return false;
	if (/^-?\d+$/.test(cell)) return Number(cell);
	if (/^["[{]|^(true|false|null)$/.test(cell)) return JSON.parse(cell);
	return cell;
}

export function fieldsOf(rows: Record<string, string>): Record<string, unknown> {
	return Object.fromEntries(Object.entries(rows).map(([field, cell]) => [field, cellValue(cell)]));
}

export async function recordOf(store: Store, recordType: string, id: string) {
	return (await store.read(recordType)).find((record) => record.id === id);
}

export async function recordsOf(store: Store, recordType: string, ids: string[]) {
	return (await store.read(recordType)).filter((record) => ids.includes(record.id));
}

export function shown(world: DeviceWorld, label: string, fields: Record<string, unknown>): Shown {
	return { id: idOf(world, label), ...fields };
}

const STATUS_FIELDS: Record<string, (cell: string) => [keyof SyncStatus, unknown]> = {
	state: (cell) => ['state', cell],
	waiting: (cell) => ['waiting', Number(cell)],
	'last synced at': (cell) => ['lastSyncedAt', cell === 'never' ? undefined : at(cell)],
	pulled: (cell) => ['pulled', Number(cell)]
};

export function statusOf(table: DataTable): SyncStatus {
	return Object.fromEntries(
		Object.entries(table.rowsHash()).map(([field, cell]) => STATUS_FIELDS[field](cell))
	) as unknown as SyncStatus;
}

export function syncsByItself(device: SyncDevice, options: Partial<AutoSyncOptions> = {}) {
	const syncing = autoSync(device.store, {
		signedIn: () => device.signedIn,
		timers: fakeTimers(),
		...options
	});
	syncing.status.subscribe((status) => (device.status = status));
	device.syncing = device.store = syncing;
	return syncing;
}
