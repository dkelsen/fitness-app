import { Dexie } from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { openStore, type RecordType, type SafetyRule } from './store.js';
import { newId } from './uuid.js';

Dexie.dependencies.indexedDB ??= new IDBFactory();
Dexie.dependencies.IDBKeyRange ??= IDBKeyRange;

const program: RecordType = { name: 'program', fields: ['name'] };
const day: RecordType = { name: 'day', fields: ['programId', 'name'] };

const hideDaysOfHiddenPrograms: SafetyRule = async (days, _clockOf, read) => {
	const shown = new Set((await read('program')).map((record) => record.id));
	return days.filter((record) => shown.has(record.programId as string));
};

const hideDeletedNames: SafetyRule = (programs) =>
	programs.filter((record) => record.name !== 'Hidden');

async function open(safetyRules: Record<string, SafetyRule>) {
	return openStore({
		indexedDB: new IDBFactory(),
		IDBKeyRange,
		recordTypes: [program, day],
		safetyRules
	});
}

describe('a safety rule that reads another record type', () => {
	it('sees the other type as shown, after that type’s own rule', async () => {
		const store = await open({ day: hideDaysOfHiddenPrograms, program: hideDeletedNames });
		const [kept, deleted, hidden] = [newId(), newId(), newId()];
		const [push, pull, legs] = [newId(), newId(), newId()];
		await store.writeMany([
			{ recordType: 'program', id: kept, fields: { name: 'Push Pull Legs' } },
			{ recordType: 'program', id: deleted, fields: { name: 'Upper Lower' } },
			{ recordType: 'program', id: hidden, fields: { name: 'Hidden' } },
			{ recordType: 'day', id: push, fields: { programId: kept, name: 'Push' } },
			{ recordType: 'day', id: pull, fields: { programId: deleted, name: 'Upper' } },
			{ recordType: 'day', id: legs, fields: { programId: hidden, name: 'Full' } }
		]);
		await store.remove('program', deleted);

		expect(await store.read('day')).toEqual([{ id: push, programId: kept, name: 'Push' }]);
		store.close();
	});

	it('updates a live read when the other type changes', async () => {
		const store = await open({ day: hideDaysOfHiddenPrograms });
		const [programId, dayId] = [newId(), newId()];
		await store.write('program', programId, { name: 'Push Pull Legs' });
		await store.write('day', dayId, { programId, name: 'Push' });
		let days: unknown;
		const stop = store.live('day').subscribe((shown) => (days = shown));
		await expect.poll(() => days).toEqual([{ id: dayId, programId, name: 'Push' }]);

		await store.remove('program', programId);

		await expect.poll(() => days).toEqual([]);
		stop();
		store.close();
	});

	it('refuses rules that read each other in a circle', async () => {
		const readsDays: SafetyRule = async (records, _clockOf, read) => {
			await read('day');
			return records;
		};
		const readsPrograms: SafetyRule = async (records, _clockOf, read) => {
			await read('program');
			return records;
		};
		const store = await open({ program: readsDays, day: readsPrograms });

		await expect(store.read('program')).rejects.toThrow(
			'Safety rules read in a circle: program → day → program'
		);
		store.close();
	});
});
