// The store on one Device, without a server: registering record types and writing.
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { openStore, type RecordType } from './store.js';
import { newId } from './uuid.js';

const note: RecordType = { name: 'note', fields: ['text'] };

function open(
	recordTypes: RecordType[],
	options: { indexedDB?: IDBFactory; now?: () => number } = {}
) {
	return openStore({ indexedDB: new IDBFactory(), IDBKeyRange, recordTypes, ...options });
}

describe('the store', () => {
	it('refuses a record type registered twice', async () => {
		await expect(open([note, { name: 'note', fields: ['title'] }])).rejects.toThrow(
			'Record type note is registered twice'
		);
	});

	it.each(['id', 'deleted'])('refuses a record type with a field named %s', async (field) => {
		await expect(open([{ name: 'note', fields: ['text', field] }])).rejects.toThrow(
			`Record type note can't have a field named ${field}`
		);
	});

	it('refuses to write or read a record type that is not registered', async () => {
		const store = await open([note]);

		await expect(store.write('exercise', newId(), { name: 'Bench' })).rejects.toThrow(
			'Unknown record type exercise'
		);
		await expect(store.remove('exercise', newId())).rejects.toThrow('Unknown record type exercise');
		await expect(store.read('exercise')).rejects.toThrow('Unknown record type exercise');
		store.close();
	});

	it('refuses a write with a field the record type does not have, and stores none of it', async () => {
		const store = await open([note]);
		const id = newId();

		await expect(store.write('note', id, { text: 'Bench', title: 'Bench' })).rejects.toThrow(
			'Unknown field title of note'
		);
		await expect(store.write('note', id, { deleted: true })).rejects.toThrow(
			'Unknown field deleted of note'
		);
		expect(await store.read('note')).toEqual([]);
		store.close();
	});

	it('undeletes a record with the write deleted = false, but deletes only through remove', async () => {
		const store = await open([note]);
		const id = newId();
		await store.write('note', id, { text: 'Bench' });
		await store.remove('note', id);
		expect(await store.read('note')).toEqual([]);

		await store.write('note', id, { deleted: false });

		expect(await store.read('note')).toEqual([{ id, text: 'Bench', deleted: false }]);
		await expect(store.write('note', id, { deleted: true })).rejects.toThrow(
			'Unknown field deleted of note'
		);
		await expect(store.write('note', id, { pinned: false })).rejects.toThrow(
			'Unknown field pinned of note'
		);
		expect(await store.read('note')).toEqual([{ id, text: 'Bench', deleted: false }]);
		store.close();
	});

	it('shows a write at once, before any sync, with the latest value per field', async () => {
		const store = await open([note, { name: 'set', fields: ['reps', 'weight'] }]);
		const first = newId(1_800_000_000_000);
		const second = newId(1_800_000_000_001);

		await store.write('note', second, { text: 'Squat' });
		await store.write('note', first, { text: 'Bench' });
		await store.write('note', first, { text: 'Bench 5x5' });
		await store.write('set', first, { reps: 5, weight: 100 });
		await store.write('set', first, { reps: 4 });

		expect(await store.read('note')).toEqual([
			{ id: first, text: 'Bench 5x5' },
			{ id: second, text: 'Squat' }
		]);
		expect(await store.read('set')).toEqual([{ id: first, reps: 4, weight: 100 }]);
		store.close();
	});

	it('makes the device id once and keeps it when the app opens again', async () => {
		const indexedDB = new IDBFactory();
		const first = await open([note], { indexedDB });
		const other = await open([note]);
		const id = first.deviceId;
		first.close();
		other.close();

		const again = await open([note], { indexedDB });

		expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
		expect(again.deviceId).toBe(id);
		expect(other.deviceId).not.toBe(id);
		again.close();
	});

	it('lets the later of two writes in the same ms win, also after the app opens again', async () => {
		const indexedDB = new IDBFactory();
		const now = () => 1_800_000_000_000;
		const id = newId();
		const store = await open([note], { indexedDB, now });
		await store.write('note', id, { text: 'first' });
		await store.write('note', id, { text: 'second' });
		expect(await store.read('note')).toEqual([{ id, text: 'second' }]);
		store.close();

		const again = await open([note], { indexedDB, now });
		await again.write('note', id, { text: 'third' });

		expect(await again.read('note')).toEqual([{ id, text: 'third' }]);
		again.close();
	});

	it('lets each later write win while the wall clock jumps ahead, goes back and stands still', async () => {
		// A clock set ahead and then fixed, the same ms twice, and a clock reset to 1970.
		const times = [
			1_800_000_000_000, 1_900_000_000_000, 1_800_000_000_000, 1_800_000_000_000, 0,
			1_900_000_000_000, 1_900_000_000_001
		];
		let now = times[0];
		const id = newId();
		const store = await open([note], { now: () => now });

		for (const [i, time] of times.entries()) {
			now = time;
			await store.write('note', id, { text: `edit ${i}` });

			expect(await store.read('note')).toEqual([{ id, text: `edit ${i}` }]);
		}
		store.close();
	});
});
