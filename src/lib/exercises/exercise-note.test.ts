import { Dexie } from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { SAVE_FAILED } from '#lib/commands.js';
import { openStore, type Store } from '#lib/sync/store.js';
import {
	draftOf,
	EXERCISE,
	exerciseLibrary,
	exerciseSafetyRule,
	nameTaken,
	type ExerciseStore
} from './exercises.js';
import { failStorageAfterRecords } from '#lib/testing/failing-storage.js';
import { nothingLogged } from '#lib/testing/nothing-logged.js';

Dexie.dependencies.indexedDB ??= new IDBFactory();
Dexie.dependencies.IDBKeyRange ??= IDBKeyRange;

const DRAFT = {
	name: 'Zercher Squat',
	primaryMuscle: 'quads' as const,
	secondaryMuscles: [],
	timed: false
};

function waitingToSync(store: Store): Promise<number> {
	return new Promise((resolve) => {
		let stop = () => {};
		let emitted = 0;
		stop = store.progress.subscribe(({ waiting }) => {
			if (++emitted < 2) return;
			resolve(waiting);
			stop();
		});
	});
}

async function exerciseWithoutNote() {
	const store = await openStore({
		indexedDB: new IDBFactory(),
		IDBKeyRange,
		recordTypes: [{ ...EXERCISE, starting: [] }]
	});
	const exercises = exerciseLibrary(store, nothingLogged);
	const added = await exercises.add(DRAFT);
	if (!added.ok) throw new Error(added.problem);
	const read = async () => (await exercises.find(added.id))!;
	return {
		read,
		saveNote: async (note: string) => exercises.edit(added.id, { ...draftOf(await read()), note }),
		saveWithoutNote: () => exercises.edit(added.id, DRAFT),
		waiting: () => waitingToSync(store)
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
		const before = await exercise.waiting();
		expect(await exercise.saveNote(' ')).toEqual({ ok: true });
		expect(await exercise.waiting()).toBe(before);
	});

	it('sends only the note to sync when only the note changed', async () => {
		const exercise = await exerciseWithoutNote();
		const before = await exercise.waiting();
		await exercise.saveNote('Seat 4');
		expect(await exercise.waiting()).toBe(before + 1);
		expect((await exercise.read()).note).toBe('Seat 4');
	});

	it('stays as it is when a draft has no note', async () => {
		const exercise = await exerciseWithoutNote();
		await exercise.saveNote('Seat 4');
		expect(await exercise.saveWithoutNote()).toEqual({ ok: true });
		expect((await exercise.read()).note).toBe('Seat 4');
	});
});

describe('the Exercise Note, saved by itself', () => {
	async function twoWithOneName() {
		const store = await openStore({
			indexedDB: new IDBFactory(),
			IDBKeyRange,
			recordTypes: [{ ...EXERCISE, starting: [] }],
			safetyRules: { [EXERCISE.name]: exerciseSafetyRule(() => Promise.resolve(new Set())) }
		});
		const exercises = exerciseLibrary(store, nothingLogged);
		for (const id of ['first', 'second'])
			await store.write(EXERCISE.name, id, { ...DRAFT, archived: false });
		const second = (await exercises.list()).find(({ name }) => name === 'Zercher Squat (2)')!;
		return { store, exercises, second };
	}

	it('saves for an Exercise whose name another one has, and leaves the name alone', async () => {
		const { exercises, second } = await twoWithOneName();
		const { id } = second;
		expect(await exercises.edit(id, { ...draftOf(second), note: 'Seat 4' })).toEqual({
			ok: false,
			problem: nameTaken('Zercher Squat')
		});
		expect(await exercises.saveNote(id, 'Seat 4')).toEqual({ ok: true });
		expect(await exercises.find(id)).toEqual({ ...second, note: 'Seat 4' });
	});

	it('is saved without the spaces around it, and an empty one clears it', async () => {
		const { exercises, second } = await twoWithOneName();
		await exercises.saveNote(second.id, '  Seat 4\nNarrow grip \n');
		expect((await exercises.find(second.id))?.note).toBe('Seat 4\nNarrow grip');
		await exercises.saveNote(second.id, ' \n ');
		expect((await exercises.find(second.id))?.note).toBe('');
	});

	it('sends only the note to sync, and nothing when it is the same', async () => {
		const { store, exercises, second } = await twoWithOneName();
		const before = await waitingToSync(store);
		await exercises.saveNote(second.id, ' ');
		expect(await waitingToSync(store)).toBe(before);
		await exercises.saveNote(second.id, 'Seat 4');
		await exercises.saveNote(second.id, 'Seat 4 ');
		expect(await waitingToSync(store)).toBe(before + 1);
	});

	it('is refused for an Archived Exercise, and for one that is not on this Device', async () => {
		const { store, exercises, second } = await twoWithOneName();
		await store.write(EXERCISE.name, second.id, { archived: true });
		expect(await exercises.saveNote(second.id, 'Seat 4')).toEqual({
			ok: false,
			problem: 'This Exercise is Archived. Restore it first.'
		});
		expect((await exercises.find(second.id))?.note).toBe('');
		expect(await exercises.saveNote('elsewhere', 'Seat 4')).toEqual({
			ok: false,
			problem: 'This Exercise is not on this Device.'
		});
	});

	it('tells when this Device could not write it or read the Exercise', async () => {
		const { store, exercises, second } = await twoWithOneName();
		const failed = { ok: false, problem: SAVE_FAILED };
		const restore = failStorageAfterRecords(0);
		try {
			expect(await exercises.saveNote(second.id, 'Seat 4')).toEqual(failed);
		} finally {
			restore();
		}
		expect((await exercises.find(second.id))?.note).toBe('');
		const unreadable: ExerciseStore = {
			...store,
			read: () => Promise.reject(new Error('The Device storage failed'))
		};
		expect(await exerciseLibrary(unreadable, nothingLogged).saveNote(second.id, 'Seat 4')).toEqual(
			failed
		);
	});
});
