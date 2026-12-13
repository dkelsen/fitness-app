// Devices and one server across a backup restore (the restore number). The server goes
// back to a backup, so it loses the changes that came later and gives new changes `seq`s
// the Devices already saw. This file has its own world: a restore changes the shared log.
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

/** The notes with these ids, as the Device shows them. */
async function notesOn(device: Store, ids: string[]) {
	return (await device.read('note')).filter((record) => ids.includes(record.id));
}

describe('a backup restore', () => {
	it('gets back the changes the restore dropped, and both Devices end with the same data', async () => {
		const phone = await world.device();
		const laptop = await world.device();
		const [a, b, c, d] = [newId(), newId(), newId(), newId()].sort();
		await phone.write('note', a, { text: 'before the backup' });
		await phone.sync();
		await laptop.sync();
		const backup = await world.backup();

		await phone.write('note', b, { text: 'from the phone, after the backup' });
		await phone.sync();
		await laptop.write('note', c, { text: 'from the laptop, after the backup', pinned: true });
		await laptop.sync();
		await world.restore(backup);
		// A new change after the restore gets a `seq` the phone and laptop already saw.
		const tablet = await world.device();
		await tablet.write('note', d, { text: 'from the tablet, after the restore' });
		await tablet.sync();

		await phone.sync();
		await laptop.sync();
		await phone.sync();

		const expected = [
			{ id: a, text: 'before the backup' },
			{ id: b, text: 'from the phone, after the backup' },
			{ id: c, text: 'from the laptop, after the backup', pinned: true },
			{ id: d, text: 'from the tablet, after the restore' }
		];
		expect(await notesOn(phone, [a, b, c, d])).toEqual(expected);
		expect(await notesOn(laptop, [a, b, c, d])).toEqual(expected);
		// The server has every change again: a new Device gets them all.
		const fresh = await world.device();
		await fresh.sync();
		expect(await notesOn(fresh, [a, b, c, d])).toEqual(expected);
	});

	it('sends the whole log once, from the start, in the sync that sees a new restore number', async () => {
		const sent = recording(world.ownerFetch);
		const phone = await world.device({ fetch: sent.fetch });
		const other = await world.device();
		const [mine, theirs] = [newId(), newId()];
		await phone.write('note', mine, { text: 'mine' });
		await other.write('note', theirs, { text: 'theirs' });
		await other.sync();
		await phone.sync();
		await world.restore(await world.backup());

		await phone.sync();
		await phone.sync();

		const [first, , resent, next] = sent.exchanges;
		const requests = sent.exchanges.map((e) => e.request);
		expect(requests.map((request) => request.since)).toEqual([
			0,
			first.response?.nextSeq,
			0,
			resent.response?.nextSeq
		]);
		expect(requests[1].changes).toEqual([]);
		// The whole log: every change it had, its own and the ones it pulled, in their own form.
		const log = first.response?.changes.map((change) => ({ ...change, seq: undefined })) ?? [];
		const byId = (x: { changeId: string }, y: { changeId: string }) =>
			x.changeId.localeCompare(y.changeId);
		expect([...resent.request.changes].sort(byId)).toEqual(log.sort(byId));
		expect(log.map((change) => change.recordId)).toEqual(expect.arrayContaining([mine, theirs]));
		expect(next.request.changes).toEqual([]);
	});

	it('deletes nothing from a Device when the restore number changes, even when sending again fails', async () => {
		/** How many more requests reach the server before the Device is offline. */
		let reach = Infinity;
		const phone = await world.device({
			fetch: (input, init) => {
				if (reach <= 0) return Promise.reject(new TypeError('Offline'));
				reach -= 1;
				return world.ownerFetch(input, init);
			}
		});
		const backup = await world.backup();
		const [kept, removed, waiting] = [newId(), newId(), newId()].sort();
		await phone.write('note', kept, { text: 'synced', pinned: true });
		await phone.write('note', removed, { text: 'deleted' });
		await phone.remove('note', removed);
		await phone.sync();
		await world.restore(backup);
		await phone.write('note', waiting, { text: 'waiting' });
		const before = await notesOn(phone, [kept, removed, waiting]);

		// The answer shows the new restore number, then the Device goes offline.
		reach = 1;
		await expect(phone.sync()).rejects.toThrow('Offline');

		expect(before).toEqual([
			{ id: kept, text: 'synced', pinned: true },
			{ id: waiting, text: 'waiting' }
		]);
		expect(await notesOn(phone, [kept, removed, waiting])).toEqual(before);
		reach = Infinity;
		await phone.sync();
		expect(await notesOn(phone, [kept, removed, waiting])).toEqual(before);
		const fresh = await world.device();
		await fresh.sync();
		expect(await notesOn(fresh, [kept, removed, waiting])).toEqual(before);
	});
});
