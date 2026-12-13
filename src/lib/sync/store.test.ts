// The store on one Device, without a server: registering record types and writing.
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { openStore, type RecordType } from './store.js';
import { newId } from './uuid.js';

const note: RecordType = { name: 'note', fields: ['text'] };

function open(recordTypes: RecordType[]) {
	return openStore({ name: 'device', indexedDB: new IDBFactory(), IDBKeyRange, recordTypes });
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
});
