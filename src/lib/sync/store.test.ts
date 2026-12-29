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

	it('hides a starting record that starts deleted, even after a real change to it', async () => {
		const [kept, retired] = [newId(), newId()];
		const store = await open([
			{
				...note,
				starting: [
					{ id: kept, fields: { text: 'Bench' } },
					{ id: retired, fields: { text: 'Crunch' }, deleted: true }
				]
			}
		]);

		await store.write('note', retired, { text: 'Heavy Crunch' });

		expect(await store.read('note')).toEqual([{ id: kept, text: 'Bench' }]);
		store.close();
	});

	it('writes and removes records in one step, or does neither', async () => {
		const store = await open([note]);
		const [old, next] = [newId(), newId()];
		await store.write('note', old, { text: 'Bench' });
		const writes = [{ recordType: 'note', id: next, fields: { text: 'Squat' } }];
		const unknown = [{ recordType: 'nothing', id: old }];
		await expect(store.writeMany(writes, unknown)).rejects.toThrow();
		expect(await store.read('note')).toEqual([{ id: old, text: 'Bench' }]);

		await store.writeMany(writes, [{ recordType: 'note', id: old }]);

		expect(await store.read('note')).toEqual([{ id: next, text: 'Squat' }]);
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
});
