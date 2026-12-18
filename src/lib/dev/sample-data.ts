/*
 * Dev-only sample data (/dev/sample-data): Exercises that make the Exercises screens that
 * need data show, Added by you and Archived. It goes through the Exercise module, as a page
 * does. An Exercise can be archived only when something refers to it, so it marks each one
 * it archives as used (the dev "used" flag) first. It remembers what it did in localStorage,
 * so it adds nothing twice and removes only what it added.
 */
import type { ExerciseDraft, ExerciseLibrary } from '#lib/exercises/exercises.js';
import { devReferredIds, setDevReferred } from './dev-tools.js';

/** The localStorage key with what the sample data added, archived and marked as used. */
export const DEV_SAMPLE_DATA_KEY = 'dev:sample-data';

/** The sample Exercises it adds. The last one it also archives. */
export const DEV_SAMPLE_ADDED: readonly ExerciseDraft[] = [
	{ name: 'Banded Lateral Raise', primaryMuscle: 'side-delts', secondaryMuscles: [], timed: false },
	{
		name: 'Half-Kneeling Pallof Press',
		primaryMuscle: 'obliques',
		secondaryMuscles: ['abs'],
		timed: false
	},
	{ name: 'Wall Sit', primaryMuscle: 'quads', secondaryMuscles: ['glutes'], timed: true },
	{ name: 'Kettlebell Halo', primaryMuscle: 'front-delts', secondaryMuscles: [], timed: false }
];

/** The Exercises it archives: two starter Exercises and one it added. */
export const DEV_SAMPLE_ARCHIVED: readonly string[] = [
	'Smith Machine Squat',
	'Pec Deck Fly',
	'Kettlebell Halo'
];

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem' | 'removeItem'>;

interface Done {
	added: string[];
	archived: string[];
	marked: string[];
}

function doneIn(storage: Storage): Done {
	try {
		const done = JSON.parse(storage.getItem(DEV_SAMPLE_DATA_KEY) ?? '{}') as Partial<Done>;
		return { added: done.added ?? [], archived: done.archived ?? [], marked: done.marked ?? [] };
	} catch {
		return { added: [], archived: [], marked: [] };
	}
}

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Adds the sample Exercises and archives the sample ones. Skips any it finds by name. */
export async function addDevSampleData(library: ExerciseLibrary, storage: Storage): Promise<void> {
	const done = doneIn(storage);
	for (const draft of DEV_SAMPLE_ADDED) {
		if ((await library.list()).some((e) => sameName(e.name, draft.name))) continue;
		const result = await library.add(draft);
		if (result.ok) done.added.push(result.id);
	}
	for (const name of DEV_SAMPLE_ARCHIVED) {
		const exercise = (await library.list()).find((e) => sameName(e.name, name));
		if (!exercise || exercise.archived) continue;
		if (!devReferredIds(storage).has(exercise.id)) {
			setDevReferred(storage, exercise.id, true);
			done.marked.push(exercise.id);
		}
		if ((await library.archive(exercise.id)).ok) done.archived.push(exercise.id);
	}
	storage.setItem(DEV_SAMPLE_DATA_KEY, JSON.stringify(done));
}

/** Undoes `addDevSampleData`: restores, clears its used marks, then deletes what it added. */
export async function removeDevSampleData(
	library: ExerciseLibrary,
	storage: Storage
): Promise<void> {
	const done = doneIn(storage);
	for (const id of done.archived) {
		if ((await library.find(id))?.archived) await library.restore(id);
	}
	for (const id of done.marked) setDevReferred(storage, id, false);
	for (const id of done.added) {
		if (await library.find(id)) await library.remove(id);
	}
	storage.removeItem(DEV_SAMPLE_DATA_KEY);
}
