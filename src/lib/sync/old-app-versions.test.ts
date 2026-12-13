// A Device that runs an older app version keeps the changes it doesn't understand, and
// uses them after it updates (ADR 0001, "Changing the shape of data").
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

		const updated = await world.update(phone, {
			recordTypes: [note, exercise],
			appVersion: 'v2'
		});

		expect(await shown(updated, 'exercise', id)).toEqual({ id, name: 'Bench Press' });
	});
});
