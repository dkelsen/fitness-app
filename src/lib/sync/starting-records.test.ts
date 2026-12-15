// Starting records (ADR 0001): records that come with the app, with fixed ids, and are never
// written to the log. Each field acts as if a change with the lowest possible clock set it.
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import fc from 'fast-check';
import { get } from 'svelte/store';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSyncWorld, recording, type SyncWorld } from '../testing/sync-world.js';
import { openStore, type RecordType, type Store } from './store.js';
import { newId } from './uuid.js';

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

/** The lift with `id` as the Device shows it, or undefined. */
async function liftOn(device: Store, id: string) {
	return (await device.read('lift')).find((record) => record.id === id);
}

describe('starting records', () => {
	it('are on a new Device with no log, and are never put in the outbox or sent', async () => {
		const { fetch, exchanges } = recording(world.ownerFetch);
		const device = await world.device({ fetch });

		expect(get(device.progress).waiting).toBe(0);
		await device.sync();

		expect(exchanges.flatMap((exchange) => exchange.request.changes)).toEqual([]);
		expect(await device.read('lift')).toEqual([
			{ id: BENCH, name: 'Barbell Bench Press', timed: false },
			{ id: PLANK, name: 'Plank', timed: true }
		]);
	});

	it('lose each field to a real change, even one with the earliest wall clock', async () => {
		const device = await world.device({ now: () => 0 });

		await device.write('lift', PLANK, { name: 'Front Plank' });

		expect(await liftOn(device, PLANK)).toEqual({ id: PLANK, name: 'Front Plank', timed: true });
	});

	it('can be deleted like any record', async () => {
		const device = await world.device();

		await device.remove('lift', BENCH);

		expect(await device.read('lift')).toEqual([{ id: PLANK, name: 'Plank', timed: true }]);
	});

	it('show an edit made on another Device after both sync', async () => {
		const phone = await world.device();
		const laptop = await world.device();
		const name = `Paused Bench Press ${newId()}`;

		await phone.write('lift', BENCH, { name });
		await phone.sync();
		await laptop.sync();

		expect(await liftOn(laptop, BENCH)).toEqual({ id: BENCH, name, timed: false });
	});

	it('come back with the real changes on top after the record tables are rebuilt', async () => {
		const device = await world.device({ appVersion: 'v1' });
		await device.write('lift', PLANK, { timed: false });

		const updated = await world.update(device, { appVersion: 'v2' });

		expect(await updated.read('lift')).toEqual([
			{ id: BENCH, name: 'Barbell Bench Press', timed: false },
			{ id: PLANK, name: 'Plank', timed: false }
		]);
	});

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
				// A fresh log for each run, so the starting records are the same as on a new Device.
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
				// Any real change beats the starting value. A field no change set keeps it.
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
