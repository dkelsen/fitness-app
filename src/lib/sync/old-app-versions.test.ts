// A Device that runs an older app version keeps the changes it doesn't understand, and
// uses them after it updates (ADR 0001, "Changing the shape of data").
import fc from 'fast-check';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSyncWorld, type SyncWorld } from '../testing/sync-world.js';
import type { Store } from './store.js';
import { newId } from './uuid.js';

const note = { name: 'note', fields: ['text'] };
const exercise = { name: 'exercise', fields: ['name'] };

let world: SyncWorld;

beforeAll(async () => {
	world = await createSyncWorld({ recordTypes: [note] });
});

afterAll(async () => {
	await world?.close();
});

/** The record of `recordType` with `id` as the Device shows it, or undefined. */
async function shown(device: Store, recordType: string, id: string) {
	return (await device.read(recordType)).find((record) => record.id === id);
}

describe('a Device on an older app version', () => {
	it('keeps a record type it does not register, and shows it after an update', async () => {
		const laptop = await world.device({ recordTypes: [note, exercise], appVersion: 'v2' });
		const phone = await world.device({ recordTypes: [note], appVersion: 'v1' });
		const id = newId();
		await laptop.write('exercise', id, { name: 'Bench Press' });
		await laptop.sync();
		await phone.sync();

		await expect(phone.read('exercise')).rejects.toThrow('Unknown record type exercise');

		const updated = await world.update(phone, {
			recordTypes: [note, exercise],
			appVersion: 'v2'
		});

		expect(await shown(updated, 'exercise', id)).toEqual({ id, name: 'Bench Press' });
	});

	it('rebuilds when only the schema version changes', async () => {
		const laptop = await world.device({ recordTypes: [note, exercise] });
		const phone = await world.device({ recordTypes: [note] });
		const id = newId();
		await laptop.write('exercise', id, { name: 'Squat' });
		await laptop.sync();
		await phone.sync();

		const updated = await world.update(phone, { recordTypes: [note, exercise], schemaVersion: 2 });

		expect(await shown(updated, 'exercise', id)).toEqual({ id, name: 'Squat' });
	});

	it('keeps a field it does not know, leaves it out, and shows it after an update', async () => {
		const pinnedNote = { name: 'note', fields: ['text', 'pinned'] };
		const laptop = await world.device({ recordTypes: [pinnedNote], appVersion: 'v2' });
		const phone = await world.device({ recordTypes: [note], appVersion: 'v1' });
		const id = newId();
		await laptop.write('note', id, { text: 'Bench 5x5', pinned: true });
		await laptop.sync();
		await phone.sync();

		expect(await shown(phone, 'note', id)).toEqual({ id, text: 'Bench 5x5' });

		const updated = await world.update(phone, { recordTypes: [pinnedNote], appVersion: 'v2' });

		expect(await shown(updated, 'note', id)).toEqual({ id, text: 'Bench 5x5', pinned: true });
	});

	it('shows after a rebuild the same records the merges showed, on both Devices', async () => {
		const step = fc.oneof(
			fc.record({
				kind: fc.constant('write' as const),
				device: fc.nat(1),
				record: fc.nat(2),
				fields: fc.record(
					{ text: fc.string({ maxLength: 3 }), pinned: fc.boolean() },
					{ requiredKeys: [] }
				)
			}),
			fc.record({ kind: fc.constant('remove' as const), device: fc.nat(1), record: fc.nat(2) }),
			fc.record({ kind: fc.constant('sync' as const), device: fc.nat(1) })
		);
		const pinnedNote = { name: 'note', fields: ['text', 'pinned'] };

		await fc.assert(
			fc.asyncProperty(fc.array(step, { maxLength: 12 }), async (steps) => {
				let devices = [
					await world.device({ recordTypes: [pinnedNote] }),
					await world.device({ recordTypes: [pinnedNote] })
				];
				const ids = [newId(), newId(), newId()];
				for (const s of steps) {
					const device = devices[s.device];
					if (s.kind === 'write') await device.write('note', ids[s.record], s.fields);
					else if (s.kind === 'remove') await device.remove('note', ids[s.record]);
					else await device.sync();
				}
				const ofThisRun = async (device: Store) =>
					(await device.read('note')).filter((record) => ids.includes(record.id));
				const merged = await Promise.all(devices.map(ofThisRun));

				devices = await Promise.all(
					devices.map((device) =>
						world.update(device, { recordTypes: [pinnedNote], appVersion: 'rebuilt' })
					)
				);

				expect(await Promise.all(devices.map(ofThisRun))).toEqual(merged);
			}),
			{ numRuns: 25 }
		);
	});

	it('keeps changes waiting to be sent through an update, and sends them after', async () => {
		const phone = await world.device({ appVersion: 'v1' });
		const laptop = await world.device({ appVersion: 'v1' });
		const id = newId();
		await phone.write('note', id, { text: 'written offline' });

		const updated = await world.update(phone, { appVersion: 'v2' });
		expect(await shown(updated, 'note', id)).toEqual({ id, text: 'written offline' });
		await updated.sync();
		await laptop.sync();

		expect(await shown(laptop, 'note', id)).toEqual({ id, text: 'written offline' });
	});
});
