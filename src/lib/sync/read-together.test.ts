import { Dexie } from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import {
	openStore,
	type ReadRecords,
	type RecordType,
	type SafetyRule,
	type Shown,
	type Store
} from './store.js';
import { newId } from './uuid.js';

Dexie.dependencies.indexedDB ??= new IDBFactory();
Dexie.dependencies.IDBKeyRange ??= IDBKeyRange;

const program: RecordType = { name: 'program', fields: ['name'] };
const day: RecordType = { name: 'day', fields: ['programId', 'name'] };

const note: RecordType = { name: 'note', fields: ['text'] };

const hideDaysOfHiddenPrograms: SafetyRule = async (days, _clockOf, read) => {
	const shown = new Set((await read('program')).map((record) => record.id));
	return days.filter((record) => shown.has(record.programId as string));
};

async function open() {
	const store = await openStore({
		indexedDB: new IDBFactory(),
		IDBKeyRange,
		recordTypes: [program, day, note],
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

function countRuns(store: Store, query: (read: ReadRecords) => Promise<Shown[]>) {
	const runs: { count: number; shown: unknown } = { count: 0, shown: undefined };
	const stop = store
		.watch((read) => {
			runs.count += 1;
			return query(read);
		})
		.subscribe((records) => (runs.shown = records?.[0]?.name));
	return { runs, stop };
}

describe('reading several record types together', () => {
	it('gives one state, also when a write arrives between two reads', async () => {
		const { store, rename } = await open();
		await rename('before');
		let writes = 0;

		const shown = await store.snapshot(async (read) => {
			const programs = await read('program');
			await rename(`write ${++writes}`);
			const days = await read('day');
			return [...programs, ...days].map((record) => record.name);
		});

		expect(shown).toHaveLength(2);
		expect(new Set(shown).size).toBe(1);
		expect(await store.snapshot(namesOf)).toEqual([`write ${writes}`, `write ${writes}`]);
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

	it('stays still when a type that it does not read changes', async () => {
		const { store, rename } = await open();
		await rename('Push');
		const { runs, stop } = countRuns(store, (read) => read('program'));
		await expect.poll(() => runs.shown).toBe('Push');
		const before = runs.count;

		for (let count = 1; count <= 5; count++) {
			await store.write('note', newId(), { text: `note ${count}` });
			await new Promise((resolve) => setTimeout(resolve, 20));
		}

		expect(runs.count).toBe(before);
		await rename('Pull');
		await expect.poll(() => runs.shown).toBe('Pull');
		stop();
		store.close();
	});

	it('follows a type that it asks for only after a change', async () => {
		const { store, rename } = await open();
		const noteId = newId();
		await store.write('note', noteId, { text: 'first' });
		let shown: unknown;
		const stop = store
			.watch(async (read) => {
				const programs = await read('program');
				return programs.length ? (await read('note'))[0].text : 'no Program';
			})
			.subscribe((text) => (shown = text));
		await expect.poll(() => shown).toBe('no Program');

		await rename('Push');
		await expect.poll(() => shown).toBe('first');
		await store.write('note', noteId, { text: 'second' });

		await expect.poll(() => shown).toBe('second');
		stop();
		store.close();
	});
});
