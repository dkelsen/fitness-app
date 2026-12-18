import Dexie from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { openStore } from '#lib/sync/store.js';
import { addedByYou, archivedExercises } from '#lib/exercises/browse.js';
import { EXERCISE, exerciseLibrary, exerciseSafetyRule } from '#lib/exercises/exercises.js';
import { devReferredIds, withDevReferred } from './dev-tools.js';
import { addDevSampleData, autoAddDevSampleData, removeDevSampleData } from './sample-data.js';

Dexie.dependencies.indexedDB ??= new IDBFactory();
Dexie.dependencies.IDBKeyRange ??= IDBKeyRange;

function memory() {
	const values = new Map<string, string>();
	return {
		getItem: (key: string) => values.get(key) ?? null,
		setItem: (key: string, value: string) => void values.set(key, value),
		removeItem: (key: string) => void values.delete(key)
	};
}

/** The real library on a fresh store with the starter Exercises, wired like device-store.ts. */
async function setUp() {
	const storage = memory();
	const referred = withDevReferred(() => false, storage);
	const store = await openStore({
		indexedDB: new IDBFactory(),
		IDBKeyRange,
		recordTypes: [EXERCISE],
		fetch: () => Promise.reject(new Error('offline')),
		safetyRules: { exercise: exerciseSafetyRule(referred) }
	});
	return { storage, library: exerciseLibrary(store, { isReferredTo: referred }) };
}

describe('the dev sample data', () => {
	it('adds Exercises for Added by you and Archived, once only', async () => {
		const { storage, library } = await setUp();
		await addDevSampleData(library, storage);
		await addDevSampleData(library, storage);

		const all = await library.list();
		expect(addedByYou(all).map((e) => e.name)).toEqual([
			'Banded Lateral Raise',
			'Half-Kneeling Pallof Press',
			'Wall Sit'
		]);
		expect(archivedExercises(all).map((e) => e.name)).toEqual([
			'Kettlebell Halo',
			'Pec Deck Fly',
			'Smith Machine Squat'
		]);
		expect(all.find((e) => e.name === 'Wall Sit')?.timed).toBe(true);
		expect(devReferredIds(storage).size).toBe(3);
	});

	it('removes what it added, restores what it archived, and clears its used marks', async () => {
		const { storage, library } = await setUp();
		const before = await library.list();
		await addDevSampleData(library, storage);
		await removeDevSampleData(library, storage);

		expect(await library.list()).toEqual(before);
		expect(devReferredIds(storage).size).toBe(0);
	});

	it('keeps a used mark set before it', async () => {
		const { storage, library } = await setUp();
		const pec = (await library.list()).find((e) => e.name === 'Pec Deck Fly')!;
		storage.setItem('dev:referred', JSON.stringify([pec.id]));
		await addDevSampleData(library, storage);
		await removeDevSampleData(library, storage);

		expect(devReferredIds(storage)).toEqual(new Set([pec.id]));
		expect((await library.find(pec.id))?.archived).toBe(false);
	});

	it('adds itself once per browser, and stays off after Remove', async () => {
		const { storage, library } = await setUp();
		const before = await library.list();
		await autoAddDevSampleData(library, storage);
		expect(addedByYou(await library.list())).toHaveLength(3);

		await removeDevSampleData(library, storage);
		await autoAddDevSampleData(library, storage);
		expect(await library.list()).toEqual(before);
	});
});
