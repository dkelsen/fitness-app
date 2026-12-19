import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSyncWorld, recording, type SyncWorld } from '../testing/sync-world.js';
import type { Store } from './store.js';
import { newId } from './uuid.js';

const note = { name: 'note', fields: ['text', 'pinned'] };

let world: SyncWorld;

beforeAll(async () => {
	world = await createSyncWorld({ recordTypes: [note] });
});

afterAll(async () => {
	await world?.close();
});

async function noteOn(device: Store, id: string) {
	return (await device.read('note')).find((record) => record.id === id);
}

describe('two Devices and one server', () => {
	it('stores a change once when its answer was lost and it is sent again', async () => {
		let loseAnswer = true;
		const phone = await world.device({
			fetch: async (input, init) => {
				const response = await world.ownerFetch(input, init);
				if (!loseAnswer) return response;
				loseAnswer = false;
				throw new TypeError('The connection dropped');
			}
		});
		const pulled = recording(world.ownerFetch);
		const tablet = await world.device({ fetch: pulled.fetch });
		const id = newId();
		await phone.write('note', id, { text: 'Lunges' });

		await expect(phone.sync()).rejects.toThrow('The connection dropped');
		await phone.sync();
		await tablet.sync();

		const fromLog = pulled.exchanges[0].response?.changes.filter((c) => c.recordId === id);
		expect(fromLog?.map((c) => c.field)).toEqual(['text']);
		expect(await noteOn(phone, id)).toEqual({ id, text: 'Lunges' });
		expect(await noteOn(tablet, id)).toEqual({ id, text: 'Lunges' });
	});

	it('keeps the outbox and changes nothing when the server refuses the sync', async () => {
		const phone = await world.device({ fetch: world.fetchAs('') });
		const id = newId();
		await phone.write('note', id, { text: 'Curl 3x12' });

		await expect(phone.sync()).rejects.toMatchObject({ name: 'SyncError', status: 401 });
		expect(await noteOn(phone, id)).toEqual({ id, text: 'Curl 3x12' });
	});
});
