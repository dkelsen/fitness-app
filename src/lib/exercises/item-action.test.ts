import Dexie from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { openStore } from '#lib/sync/store.js';
import { closeSnackbar, currentSnackbar } from '#lib/snackbar/snackbar.svelte.js';
import { EXERCISE, exerciseLibrary, exerciseSafetyRule, type Exercise } from './exercises.js';
import { itemAction } from './item-action.js';

Dexie.dependencies.indexedDB ??= new IDBFactory();
Dexie.dependencies.IDBKeyRange ??= IDBKeyRange;

/** A library on a fresh store with one Exercise; `referred` says if something refers to it. */
async function oneExercise(referred: boolean) {
	const isReferredTo = () => referred;
	const store = await openStore({
		indexedDB: new IDBFactory(),
		IDBKeyRange,
		recordTypes: [{ ...EXERCISE, starting: [] }],
		fetch: () => Promise.reject(new Error('offline')),
		safetyRules: { exercise: exerciseSafetyRule(isReferredTo) }
	});
	const library = exerciseLibrary(store, { isReferredTo });
	const added = await library.add({
		name: 'Belt Squat',
		primaryMuscle: 'quads',
		secondaryMuscles: [],
		timed: false
	});
	if (!added.ok) throw new Error(added.problem);
	const find = async () => (await library.list()).find((one) => one.id === added.id);
	return { library, find, exercise: (await find()) as Exercise };
}

describe('the one item action of an Exercise', () => {
	it('is Delete when nothing refers to it: deletes at once, Undo brings it back', async () => {
		closeSnackbar();
		const { library, find, exercise } = await oneExercise(false);
		const action = itemAction(library, exercise);
		expect(action).toMatchObject({ label: 'Delete', danger: true });

		expect(await action.run()).toBe(true);
		expect(await find()).toBeUndefined();
		expect(currentSnackbar()?.text).toBe('Belt Squat deleted');

		await currentSnackbar()?.action?.run();
		expect((await find())?.name).toBe('Belt Squat');
	});

	it('is Archive when something refers to it: archives at once, Undo restores', async () => {
		closeSnackbar();
		const { library, find, exercise } = await oneExercise(true);
		const action = itemAction(library, exercise);
		expect(action).toMatchObject({ label: 'Archive', danger: false });

		expect(await action.run()).toBe(true);
		expect((await find())?.archived).toBe(true);
		expect(currentSnackbar()?.text).toBe('Belt Squat archived');

		await currentSnackbar()?.action?.run();
		expect((await find())?.archived).toBe(false);
	});

	it('is Restore on an Archived one: restores at once, Undo archives it again', async () => {
		closeSnackbar();
		const { library, find, exercise } = await oneExercise(true);
		await library.archive(exercise.id);
		const action = itemAction(library, (await find()) as Exercise);
		expect(action).toMatchObject({ label: 'Restore', danger: false });

		expect(await action.run()).toBe(true);
		expect((await find())?.archived).toBe(false);
		expect(currentSnackbar()?.text).toBe('Belt Squat restored');

		await currentSnackbar()?.action?.run();
		expect((await find())?.archived).toBe(true);
	});
});
