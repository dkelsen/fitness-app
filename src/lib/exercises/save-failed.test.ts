import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { catalogueId, TEST_EXERCISES } from '#lib/testing/exercise-catalogue.js';
import { failStorageAfterRecords } from '#lib/testing/failing-storage.js';
import { openStore } from '#lib/sync/store.js';
import { EXERCISE, exerciseLibrary, type ExerciseDraft } from './exercises.js';
import { nothingLogged } from '#lib/testing/nothing-logged.js';

const DRAFT: ExerciseDraft = {
	name: 'Zercher Squat',
	primaryMuscle: 'quads',
	secondaryMuscles: [],
	timed: false
};

async function failing() {
	const store = await openStore({
		indexedDB: new IDBFactory(),
		IDBKeyRange,
		recordTypes: [{ ...EXERCISE, starting: TEST_EXERCISES }]
	});
	await store.read(EXERCISE.name);
	return { exercises: exerciseLibrary(store, nothingLogged), restore: failStorageAfterRecords(0) };
}

describe('an Exercise write when the Device storage fails', () => {
	const failed = { ok: false, problem: 'This Device could not save it. Try again.' };

	it('tells that a new Exercise was not saved', async () => {
		const { exercises, restore } = await failing();
		try {
			expect(await exercises.add(DRAFT)).toEqual(failed);
		} finally {
			restore();
		}
	});

	it('tells that an edit of an Exercise was not saved', async () => {
		const { exercises, restore } = await failing();
		try {
			expect(await exercises.edit(catalogueId('Plank'), { ...DRAFT, timed: true })).toEqual(failed);
		} finally {
			restore();
		}
	});
});
