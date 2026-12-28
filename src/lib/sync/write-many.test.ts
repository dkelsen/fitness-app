import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { afterEach, describe, expect, it } from 'vitest';
import { changeLog } from '../testing/change-log.js';
import { failStorageAfterRecords } from '../testing/failing-storage.js';
import { openStore, type RecordType } from './store.js';
import { newId } from './uuid.js';

const program: RecordType = { name: 'program', fields: ['name'] };
const day: RecordType = { name: 'day', fields: ['programId', 'name'] };

let restoreStorage = () => {};
afterEach(() => restoreStorage());

async function open() {
	const indexedDB = new IDBFactory();
	const store = await openStore({ indexedDB, IDBKeyRange, recordTypes: [program, day] });
	const written = async () =>
		(await changeLog(indexedDB)).map(({ recordType, field, value }) => ({
			recordType,
			field,
			value
		}));
	return { store, written };
}

describe('writing several records at once', () => {
	it('writes every record, each with only its changed fields', async () => {
		const { store, written } = await open();
		const [programId, first, second] = [newId(), newId(), newId()];
		await store.write('day', first, { programId, name: 'Day 1' });

		await store.writeMany([
			{ recordType: 'program', id: programId, fields: { name: 'Push Pull Legs' } },
			{ recordType: 'day', id: first, fields: { programId, name: 'Push' } },
			{ recordType: 'day', id: second, fields: { programId, name: 'Pull' } }
		]);

		expect(await store.read('program')).toEqual([{ id: programId, name: 'Push Pull Legs' }]);
		expect(await store.read('day')).toEqual(
			[
				{ id: first, programId, name: 'Push' },
				{ id: second, programId, name: 'Pull' }
			].sort((a, b) => a.id.localeCompare(b.id))
		);
		expect(await written()).toEqual([
			{ recordType: 'day', field: 'programId', value: programId },
			{ recordType: 'day', field: 'name', value: 'Day 1' },
			{ recordType: 'program', field: 'name', value: 'Push Pull Legs' },
			{ recordType: 'day', field: 'name', value: 'Push' },
			{ recordType: 'day', field: 'programId', value: programId },
			{ recordType: 'day', field: 'name', value: 'Pull' }
		]);
		store.close();
	});

	it('compares a second write of a field in the same step with the first', async () => {
		const { store, written } = await open();
		const programId = newId();
		await store.write('program', programId, { name: 'Upper Lower' });

		await store.writeMany([
			{ recordType: 'program', id: programId, fields: { name: 'Push Pull Legs' } },
			{ recordType: 'program', id: programId, fields: { name: 'Upper Lower' } },
			{ recordType: 'program', id: programId, fields: { name: 'Upper Lower' } }
		]);

		expect(await store.read('program')).toEqual([{ id: programId, name: 'Upper Lower' }]);
		expect(await written()).toEqual([
			{ recordType: 'program', field: 'name', value: 'Upper Lower' },
			{ recordType: 'program', field: 'name', value: 'Push Pull Legs' },
			{ recordType: 'program', field: 'name', value: 'Upper Lower' }
		]);
		store.close();
	});

	it('writes nothing when the storage fails part-way', async () => {
		const { store, written } = await open();
		const [programId, dayId] = [newId(), newId()];
		await store.write('program', programId, { name: 'Upper Lower' });
		const before = await written();

		restoreStorage = failStorageAfterRecords(1);
		await expect(
			store.writeMany([
				{ recordType: 'program', id: programId, fields: { name: 'Push Pull Legs' } },
				{ recordType: 'day', id: dayId, fields: { programId, name: 'Day 1' } }
			])
		).rejects.toThrow('The Device storage failed');
		restoreStorage();

		expect(await store.read('program')).toEqual([{ id: programId, name: 'Upper Lower' }]);
		expect(await store.read('day')).toEqual([]);
		expect(await written()).toEqual(before);
		store.close();
	});

	it('refuses the whole step when one record has an unknown field', async () => {
		const { store, written } = await open();

		await expect(
			store.writeMany([
				{ recordType: 'program', id: newId(), fields: { name: 'Push Pull Legs' } },
				{ recordType: 'day', id: newId(), fields: { sets: 3 } }
			])
		).rejects.toThrow('Unknown field sets of day');

		expect(await written()).toEqual([]);
		store.close();
	});
});

describe('deleting several records at once', () => {
	it('deletes each of them, of any record type, and leaves the rest', async () => {
		const { store, written } = await open();
		const [programId, kept, gone] = [newId(), newId(), newId()];
		await store.writeMany([
			{ recordType: 'program', id: programId, fields: { name: 'Push Pull Legs' } },
			{ recordType: 'day', id: kept, fields: { programId, name: 'Push' } },
			{ recordType: 'day', id: gone, fields: { programId, name: 'Pull' } }
		]);
		const before = (await written()).length;

		await store.removeMany([
			{ recordType: 'program', id: programId },
			{ recordType: 'day', id: gone },
			{ recordType: 'day', id: gone }
		]);

		expect(await store.read('program')).toEqual([]);
		expect(await store.read('day')).toEqual([{ id: kept, programId, name: 'Push' }]);
		expect((await written()).slice(before)).toEqual([
			{ recordType: 'program', field: 'deleted', value: true },
			{ recordType: 'day', field: 'deleted', value: true }
		]);
		store.close();
	});

	it('deletes nothing when the storage fails part-way', async () => {
		const { store, written } = await open();
		const [first, second] = [newId(), newId()];
		await store.writeMany([
			{ recordType: 'program', id: first, fields: { name: 'Push Pull Legs' } },
			{ recordType: 'program', id: second, fields: { name: 'Upper Lower' } }
		]);
		const before = await written();

		restoreStorage = failStorageAfterRecords(1);
		await expect(
			store.removeMany([
				{ recordType: 'program', id: first },
				{ recordType: 'program', id: second }
			])
		).rejects.toThrow('The Device storage failed');
		restoreStorage();

		expect(await store.read('program')).toHaveLength(2);
		expect(await written()).toEqual(before);
		store.close();
	});

	it('refuses the whole step when one record type is unknown', async () => {
		const { store } = await open();
		const programId = newId();
		await store.write('program', programId, { name: 'Push Pull Legs' });

		await expect(
			store.removeMany([
				{ recordType: 'program', id: programId },
				{ recordType: 'week', id: newId() }
			])
		).rejects.toThrow('Unknown record type week');

		expect(await store.read('program')).toHaveLength(1);
		store.close();
	});
});
