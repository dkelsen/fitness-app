import { Dexie } from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { openStore, type ReadRecords, type RecordType, type SafetyRule } from './store.js';
import { newId } from './uuid.js';

Dexie.dependencies.indexedDB ??= new IDBFactory();
Dexie.dependencies.IDBKeyRange ??= IDBKeyRange;

const program: RecordType = { name: 'program', fields: ['name'] };
const day: RecordType = { name: 'day', fields: ['programId', 'name'] };

const hideDaysOfHiddenPrograms: SafetyRule = async (days, _clockOf, read) => {
	const shown = new Set((await read('program')).map((record) => record.id));
	return days.filter((record) => shown.has(record.programId as string));
};

async function open() {
	const store = await openStore({
		indexedDB: new IDBFactory(),
		IDBKeyRange,
		recordTypes: [program, day],
		safetyRules: { day: hideDaysOfHiddenPrograms }
	});
	const [programId, dayId] = [newId(), newId()];
	const rename = (name: string) =>
		store.writeMany([
			{ recordType: 'program', id: programId, fields: { name } },
			{ recordType: 'day', id: dayId, fields: { programId, name } }
		]);
	return { store, programId, rename };
}

async function namesOf(read: ReadRecords) {
	const programs = await read('program');
	const days = await read('day');
	return [...programs, ...days].map((record) => record.name);
}

describe('reading several record types together', () => {
	it('gives one state, also when a write arrives between two reads', async () => {
		const { store, rename } = await open();
		await rename('before');
		let writing: Promise<void> | undefined;

		const shown = await store.snapshot(async (read) => {
			const programs = await read('program');
			writing = Dexie.ignoreTransaction(() => rename('after'));
			for (let wait = 0; wait < 20; wait++) await read('program');
			const days = await read('day');
			return [...programs, ...days].map((record) => record.name);
		});
		await writing;

		expect(shown).toEqual(['before', 'before']);
		expect(await store.snapshot(namesOf)).toEqual(['after', 'after']);
		store.close();
	});

	it('follows every write without showing half of one', async () => {
		const { store, rename } = await open();
		const shown: (unknown[] | undefined)[] = [];
		const stop = store.watch(namesOf).subscribe((names) => shown.push(names));
		await expect.poll(() => shown).toEqual([undefined, []]);

		for (let count = 1; count <= 20; count++) await rename(`name ${count}`);

		await expect.poll(() => shown.at(-1)).toEqual(['name 20', 'name 20']);
		for (const names of shown.slice(2)) {
			expect(names).toHaveLength(2);
			expect(new Set(names).size).toBe(1);
		}
		stop();
		store.close();
	});

	it('follows the safety rules of each type', async () => {
		const { store, programId, rename } = await open();
		await rename('Push Pull Legs');
		let shown: unknown[] | undefined;
		const stop = store
			.watch((read) => read('day'))
			.subscribe((days) => (shown = days?.map((record) => record.name)));
		await expect.poll(() => shown).toEqual(['Push Pull Legs']);

		await store.remove('program', programId);

		await expect.poll(() => shown).toEqual([]);
		stop();
		store.close();
	});
});
