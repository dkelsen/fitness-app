// The starter Exercises, through the Exercise module, with a small sample in place of the
// real list (the real list has its own tests).
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it, vi } from 'vitest';
import { openStore } from '#lib/sync/store.js';
import { addedByYou, isStarterId } from './browse.js';
import { EXERCISE, exerciseLibrary } from './exercises.js';

const { BENCH, PLANK } = vi.hoisted(() => ({
	BENCH: '0193b3a0-0000-7000-8000-00000000e001',
	PLANK: '0193b3a0-0000-7000-8000-00000000e002'
}));

vi.mock('./starters.js', () => ({
	STARTER_EXERCISES: [
		{
			id: BENCH,
			fields: {
				name: 'Barbell Bench Press',
				primaryMuscle: 'chest',
				secondaryMuscles: ['triceps', 'front-delts'],
				timed: false,
				archived: false
			}
		},
		{
			id: PLANK,
			fields: {
				name: 'Plank',
				primaryMuscle: 'abs',
				secondaryMuscles: [],
				timed: true,
				archived: false
			}
		}
	]
}));

async function library() {
	const store = await openStore({
		indexedDB: new IDBFactory(),
		IDBKeyRange,
		recordTypes: [EXERCISE],
		fetch: () => Promise.reject(new Error('offline'))
	});
	return exerciseLibrary(store);
}

describe('the starter Exercises', () => {
	it('are in the list on a new Device', async () => {
		const exercises = await library();

		expect(await exercises.list()).toEqual([
			{
				id: BENCH,
				name: 'Barbell Bench Press',
				primaryMuscle: 'chest',
				secondaryMuscles: ['triceps', 'front-delts'],
				timed: false,
				archived: false
			},
			{
				id: PLANK,
				name: 'Plank',
				primaryMuscle: 'abs',
				secondaryMuscles: [],
				timed: true,
				archived: false
			}
		]);
	});

	it('have starter ids, and an Exercise the Owner adds does not', async () => {
		const exercises = await library();
		const added = await exercises.add({
			name: 'Belt Squat',
			primaryMuscle: 'quads',
			secondaryMuscles: [],
			timed: false
		});

		expect(isStarterId(BENCH)).toBe(true);
		expect(isStarterId(PLANK)).toBe(true);
		expect(added.ok && isStarterId(added.id)).toBe(false);
	});

	it('are left out of Added by you, and an Exercise the Owner adds is in it', async () => {
		const exercises = await library();
		await exercises.add({
			name: 'Belt Squat',
			primaryMuscle: 'quads',
			secondaryMuscles: [],
			timed: false
		});

		expect(addedByYou(await exercises.list()).map((exercise) => exercise.name)).toEqual([
			'Belt Squat'
		]);
	});

	it('block adding an Exercise with the same name', async () => {
		const exercises = await library();

		expect(
			await exercises.add({
				name: 'plank',
				primaryMuscle: 'abs',
				secondaryMuscles: [],
				timed: true
			})
		).toEqual({
			ok: false,
			problem: 'Another Exercise already has this name. Names must be unique.'
		});
	});
});
