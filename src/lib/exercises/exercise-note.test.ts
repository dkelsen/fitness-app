import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { openStore } from '#lib/sync/store.js';
import { changeLog, changesSince } from '#lib/testing/change-log.js';
import { draftOf, EXERCISE, exerciseLibrary } from './exercises.js';

const DRAFT = {
	name: 'Zercher Squat',
	primaryMuscle: 'quads' as const,
	secondaryMuscles: [],
	timed: false
};

async function exerciseWithoutNote() {
	const indexedDB = new IDBFactory();
	const store = await openStore({
		indexedDB,
		IDBKeyRange,
		recordTypes: [{ ...EXERCISE, starting: [] }]
	});
	const exercises = exerciseLibrary(store);
	const added = await exercises.add(DRAFT);
	if (!added.ok) throw new Error(added.problem);
	const read = async () => (await exercises.find(added.id))!;
	return {
		read,
		saveNote: async (note: string) => exercises.edit(added.id, { ...draftOf(await read()), note }),
		saveWithoutNote: () => exercises.edit(added.id, DRAFT),
		log: () => changeLog(indexedDB),
		changesSince: (before: Awaited<ReturnType<typeof changeLog>>) => changesSince(indexedDB, before)
	};
}

describe('the Exercise Note', () => {
	it('is saved without the spaces around it, and keeps its line breaks', async () => {
		const exercise = await exerciseWithoutNote();
		await exercise.saveNote('  Seat 4\nNarrow grip \n');
		expect((await exercise.read()).note).toBe('Seat 4\nNarrow grip');
	});

	it('sends nothing to sync when an Exercise without a note is saved with an empty one', async () => {
		const exercise = await exerciseWithoutNote();
		const before = await exercise.log();
		expect(await exercise.saveNote(' ')).toEqual({ ok: true });
		expect(await exercise.changesSince(before)).toEqual([]);
	});

	it('sends only the note to sync when only the note changed', async () => {
		const exercise = await exerciseWithoutNote();
		const before = await exercise.log();
		await exercise.saveNote('Seat 4');
		expect(await exercise.changesSince(before)).toMatchObject([{ field: 'note', value: 'Seat 4' }]);
	});

	it('stays as it is when a draft has no note', async () => {
		const exercise = await exerciseWithoutNote();
		await exercise.saveNote('Seat 4');
		expect(await exercise.saveWithoutNote()).toEqual({ ok: true });
		expect((await exercise.read()).note).toBe('Seat 4');
	});
});
