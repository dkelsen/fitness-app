import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import fc from 'fast-check';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSyncWorld, type SyncWorld } from '../testing/sync-world.js';
import { formatClock } from './clock.js';
import { openStore, type ClockOf, type RecordType } from './store.js';

const BENCH = '0193b3a0-0000-7000-8000-00000000b001';
const PLANK = '0193b3a0-0000-7000-8000-00000000b002';

const lift: RecordType = {
	name: 'lift',
	fields: ['name', 'timed'],
	starting: [
		{ id: BENCH, fields: { name: 'Barbell Bench Press', timed: false } },
		{ id: PLANK, fields: { name: 'Plank', timed: true } }
	]
};

let world: SyncWorld;

beforeAll(async () => {
	world = await createSyncWorld({ recordTypes: [lift] });
});

afterAll(async () => {
	await world?.close();
});

describe('starting records', () => {
	it('show the same records on two Devices for any writes, syncs and rebuilds', async () => {
		const step = fc.oneof(
			fc.record({
				kind: fc.constant('write' as const),
				device: fc.nat(1),
				id: fc.constantFrom(BENCH, PLANK),
				name: fc.constantFrom('A', 'B'),
				now: fc.nat(3)
			}),
			fc.record({ kind: fc.constant('remove' as const), device: fc.nat(1) }),
			fc.record({ kind: fc.constant('sync' as const), device: fc.nat(1) }),
			fc.record({ kind: fc.constant('rebuild' as const), device: fc.nat(1) })
		);
		await fc.assert(
			fc.asyncProperty(fc.array(step, { maxLength: 6 }), async (steps) => {
				await world.resetLog();
				let time = 0;
				const now = () => time;
				const devices = [await world.device({ now }), await world.device({ now })];
				let version = 0;
				for (const s of steps) {
					const device = devices[s.device];
					if (s.kind === 'write') {
						time = s.now;
						await device.write('lift', s.id, { name: s.name });
					} else if (s.kind === 'remove') await device.remove('lift', PLANK);
					else if (s.kind === 'sync') await device.sync();
					else {
						version += 1;
						devices[s.device] = await world.update(device, { now, appVersion: `v${version}` });
					}
				}
				for (const device of [...devices, ...devices]) await device.sync();
				const [first, second] = await Promise.all(devices.map((d) => d.read('lift')));
				expect(second).toEqual(first);
				const bench = first.find((record) => record.id === BENCH);
				const renamed = steps.some((s) => s.kind === 'write' && s.id === BENCH);
				expect(bench?.name).toEqual(
					renamed ? expect.stringMatching(/^[AB]$/) : 'Barbell Bench Press'
				);
				expect(bench?.timed).toBe(false);
				const removed = steps.some((s) => s.kind === 'remove');
				expect(first.some((record) => record.id === PLANK)).toBe(!removed);
			}),
			{ numRuns: 15 }
		);
	});
});

describe('registering starting records', () => {
	it('refuses a starting record with a field the record type does not have', async () => {
		const broken: RecordType = {
			name: 'lift',
			fields: ['name'],
			starting: [{ id: BENCH, fields: { name: 'Bench', deleted: true } }]
		};

		await expect(
			openStore({ indexedDB: new IDBFactory(), IDBKeyRange, recordTypes: [broken] })
		).rejects.toThrow('Starting record ' + BENCH + ' of lift has an unknown field deleted');
	});
});

describe('engine properties of starting records, undelete and the clocks rules get', () => {
	const ADDED = '0193b3a0-0000-7000-8000-00000000b003';
	const IDS = [BENCH, PLANK, ADDED];
	const FIELDS = ['name', 'timed', 'deleted'];
	const STARTING_CLOCK = formatClock(0, 0, '00000000-0000-0000-0000-000000000000');

	const step = fc.oneof(
		fc.record({
			kind: fc.constant('write' as const),
			id: fc.constantFrom(...IDS),
			field: fc.constantFrom('name', 'timed'),
			value: fc.constantFrom('A', 'B', true, false)
		}),
		fc.record({ kind: fc.constant('remove' as const), id: fc.constantFrom(...IDS) }),
		fc.record({ kind: fc.constant('undelete' as const), id: fc.constantFrom(...IDS) }),
		fc.record({ kind: fc.constant('rebuild' as const) })
	);

	async function device(indexedDB: IDBFactory, appVersion: string) {
		const seen: { clockOf?: ClockOf } = {};
		const store = await openStore({
			indexedDB,
			IDBKeyRange,
			recordTypes: [lift],
			now: () => 0,
			fetch: () => Promise.reject(new Error('offline')),
			appVersion,
			safetyRules: {
				lift: (records, clockOf) => {
					seen.clockOf = clockOf;
					return records;
				}
			}
		});
		return { store, seen };
	}

	it('show the latest write of each field, starting values for the rest, through rebuilds', async () => {
		await fc.assert(
			fc.asyncProperty(fc.array(step, { maxLength: 12 }), async (steps) => {
				const indexedDB = new IDBFactory();
				let version = 0;
				let { store, seen } = await device(indexedDB, 'v0');
				const fields = new Map<string, Record<string, unknown>>(
					lift.starting!.map((record) => [record.id, { ...record.fields }])
				);
				const lastWrite = new Map<string, number>();
				for (const [i, s] of steps.entries()) {
					if (s.kind === 'rebuild') {
						store.close();
						version += 1;
						({ store, seen } = await device(indexedDB, `v${version}`));
						continue;
					}
					const written =
						s.kind === 'write' ? { [s.field]: s.value } : { deleted: s.kind === 'remove' };
					if (s.kind === 'remove') await store.remove('lift', s.id);
					else await store.write('lift', s.id, written);
					const before = fields.get(s.id) ?? {};
					const [[field, value]] = Object.entries(written);
					const unchanged =
						field === 'deleted'
							? (before.deleted ?? false) === value
							: field in before && before[field] === value;
					if (unchanged) continue;
					fields.set(s.id, { ...before, ...written });
					lastWrite.set(`${s.id} ${field}`, i);
				}

				const expected = [...fields]
					.filter(([, values]) => values.deleted !== true)
					.map(([id, values]) => ({ id, ...values }))
					.sort((a, b) => a.id.localeCompare(b.id));
				expect(await store.read('lift')).toEqual(expected);

				const clockOf = seen.clockOf!;
				const written: [number, string][] = [];
				for (const id of IDS) {
					for (const field of FIELDS) {
						const step = lastWrite.get(`${id} ${field}`);
						const clock = clockOf(id, field);
						const starting = lift.starting!.find((record) => record.id === id);
						if (step !== undefined) {
							expect(clock! > STARTING_CLOCK).toBe(true);
							written.push([step, clock!]);
						} else if (starting && field in starting.fields) {
							expect(clock).toBe(STARTING_CLOCK);
						} else expect(clock).toBeUndefined();
					}
				}
				const byStep = [...written].sort((a, b) => a[0] - b[0]).map(([, clock]) => clock);
				expect(byStep).toEqual([...byStep].sort());
				store.close();
			}),
			{ numRuns: 40 }
		);
	});
});
