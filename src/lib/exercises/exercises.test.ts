// The Exercise module, through its API, on the Device store with an in-memory IndexedDB.
import Dexie from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { openStore } from '#lib/sync/store.js';
import { get } from 'svelte/store';
import {
	EXERCISE,
	byFirstLetter,
	exerciseLibrary,
	exerciseSafetyRule,
	isReferredTo,
	nameContains,
	normalizeName,
	type Exercise,
	type ExerciseDraft
} from './exercises.js';

// Dexie's live queries need a global IndexedDB, or they never run: Node has none.
Dexie.dependencies.indexedDB ??= new IDBFactory();
Dexie.dependencies.IDBKeyRange ??= IDBKeyRange;

/** A library on a fresh store. `referred` stands in for the records of later slices. */
async function library(referred: ReadonlySet<string> = new Set()) {
	const store = await openStore({
		indexedDB: new IDBFactory(),
		IDBKeyRange,
		// No starter Exercises: these tests set up their own.
		recordTypes: [{ ...EXERCISE, starting: [] }],
		fetch: () => Promise.reject(new Error('offline')),
		safetyRules: { exercise: exerciseSafetyRule((id) => referred.has(id)) }
	});
	return {
		store,
		exercises: exerciseLibrary(store, { isReferredTo: (id) => referred.has(id) })
	};
}

const draft: ExerciseDraft = {
	name: 'Belt Squat',
	primaryMuscle: 'quads',
	secondaryMuscles: [],
	timed: false
};

describe('adding an Exercise', () => {
	it('stores it with all its fields, and it shows in the list', async () => {
		const { exercises } = await library();

		const added = await exercises.add({
			name: 'Cable Lateral Raise',
			primaryMuscle: 'side-delts',
			secondaryMuscles: ['traps'],
			timed: false
		});

		expect(added.ok).toBe(true);
		expect(await exercises.list()).toEqual([
			{
				id: added.ok ? added.id : '',
				name: 'Cable Lateral Raise',
				primaryMuscle: 'side-delts',
				secondaryMuscles: ['traps'],
				timed: false,
				archived: false
			}
		]);
	});

	it('trims the name and turns runs of spaces into one', async () => {
		const { exercises } = await library();

		await exercises.add({ ...draft, name: '  Belt \t  Squat  ' });

		expect((await exercises.list()).map((exercise) => exercise.name)).toEqual(['Belt Squat']);
	});

	it.each(['Belt Squat', 'belt squat', '  BELT   squat '])(
		'blocks %j when another Exercise is named Belt Squat, and stores nothing',
		async (name) => {
			const { exercises } = await library();
			await exercises.add(draft);

			const result = await exercises.add({ ...draft, name, primaryMuscle: 'glutes' });

			expect(result).toEqual({
				ok: false,
				problem: 'Another Exercise already has this name. Names must be unique.'
			});
			expect(await exercises.list()).toHaveLength(1);
		}
	);

	it('blocks a name that an archived Exercise has', async () => {
		const { store, exercises } = await library();
		const added = await exercises.add(draft);
		await store.write(EXERCISE.name, added.ok ? added.id : '', { archived: true });

		expect(await exercises.add(draft)).toMatchObject({ ok: false });
	});

	it('allows a name that only a deleted Exercise had', async () => {
		const { store, exercises } = await library();
		const added = await exercises.add(draft);
		await store.remove(EXERCISE.name, added.ok ? added.id : '');

		expect(await exercises.add(draft)).toMatchObject({ ok: true });
	});

	it('allows a name that only contains another name', async () => {
		const { exercises } = await library();
		await exercises.add(draft);

		expect(await exercises.add({ ...draft, name: 'Belt Squat Hold' })).toMatchObject({
			ok: true
		});
	});

	it.each([
		{ why: 'an empty name', change: { name: '   ' }, problem: 'Name the Exercise.' },
		{
			why: 'no primary Muscle',
			change: { primaryMuscle: undefined },
			problem: 'Pick a primary Muscle.'
		},
		{
			why: 'a primary Muscle that is also secondary',
			change: { primaryMuscle: 'quads', secondaryMuscles: ['glutes', 'quads'] },
			problem: "The primary Muscle can't also be a secondary Muscle."
		},
		{
			why: 'a primary Muscle that is not in the list',
			change: { primaryMuscle: 'neck' },
			problem: 'Pick a primary Muscle.'
		},
		{
			why: 'a secondary Muscle that is not in the list',
			change: { secondaryMuscles: ['glutes', 'neck'] },
			problem: 'Pick secondary Muscles from the list.'
		}
	] as const)('refuses $why, and stores nothing', async ({ change, problem }) => {
		const { exercises } = await library();

		const result = await exercises.add({ ...draft, ...(change as Partial<ExerciseDraft>) });

		expect(result).toEqual({ ok: false, problem });
		expect(await exercises.list()).toEqual([]);
	});

	it('stores secondary Muscles once each', async () => {
		const { exercises } = await library();

		await exercises.add({ ...draft, secondaryMuscles: ['glutes', 'adductors', 'glutes'] });

		expect((await exercises.list())[0].secondaryMuscles).toEqual(['glutes', 'adductors']);
	});

	it('stores a Timed Exercise as timed', async () => {
		const { exercises } = await library();

		await exercises.add({ ...draft, name: 'Plank', primaryMuscle: 'abs', timed: true });

		expect((await exercises.list())[0]).toMatchObject({ name: 'Plank', timed: true });
	});
});

/** Adds `draft` and gives its id. */
async function added(exercises: ReturnType<typeof exerciseLibrary>, change = {}) {
	const result = await exercises.add({ ...draft, ...change });
	if (!result.ok) throw new Error(result.problem);
	return result.id;
}

describe('deleting, archiving and restoring an Exercise', () => {
	it('nothing refers to an Exercise in this slice', () => {
		expect(isReferredTo('0193b3a0-0000-7000-8000-0000000000a1')).toBe(false);
	});

	it('offers Delete when nothing refers to the Exercise, and deletes it', async () => {
		const { exercises } = await library();
		const id = await added(exercises);
		const kept = await added(exercises, { name: 'Hack Squat' });

		expect(exercises.actionFor((await exercises.find(id))!)).toBe('delete');
		expect(await exercises.remove(id)).toEqual({ ok: true });

		expect((await exercises.list()).map((exercise) => exercise.id)).toEqual([kept]);
		expect(await exercises.find(id)).toBeUndefined();
	});

	it('deletes an Exercise that is not on this Device yet without complaint', async () => {
		const { exercises } = await library();

		expect(await exercises.remove('0193b3a0-0000-7000-8000-0000000000a2')).toEqual({ ok: true });
		expect(await exercises.list()).toEqual([]);
	});

	it('frees the name of a deleted Exercise', async () => {
		const { exercises } = await library();
		await exercises.remove(await added(exercises));

		expect(await exercises.add(draft)).toMatchObject({ ok: true });
	});

	it('offers Archive when something refers to the Exercise, and refuses to delete it', async () => {
		const referred = new Set<string>();
		const { exercises } = await library(referred);
		const id = await added(exercises);
		referred.add(id);

		expect(exercises.actionFor((await exercises.find(id))!)).toBe('archive');
		expect(await exercises.remove(id)).toEqual({
			ok: false,
			problem: 'Something refers to this Exercise, so it can be archived but not deleted.'
		});
		expect(await exercises.find(id)).toMatchObject({ archived: false });
	});

	it('archives an Exercise something refers to: still shown, Archived, with only Restore', async () => {
		const referred = new Set<string>();
		const { exercises } = await library(referred);
		const id = await added(exercises);
		referred.add(id);

		expect(await exercises.archive(id)).toEqual({ ok: true });

		const exercise = await exercises.find(id);
		expect(exercise).toMatchObject({ name: 'Belt Squat', archived: true });
		expect(exercises.actionFor(exercise!)).toBe('restore');
		expect(await exercises.remove(id)).toMatchObject({ ok: false });
		expect(await exercises.find(id)).toMatchObject({ archived: true });
	});

	it('refuses to archive an Exercise nothing refers to', async () => {
		const { exercises } = await library();
		const id = await added(exercises);

		expect(await exercises.archive(id)).toEqual({
			ok: false,
			problem: 'Nothing refers to this Exercise, so delete it instead.'
		});
		expect(await exercises.find(id)).toMatchObject({ archived: false });
	});

	it('keeps an archived Exercise archived when its references go', async () => {
		const referred = new Set<string>();
		const { exercises } = await library(referred);
		const id = await added(exercises);
		referred.add(id);
		await exercises.archive(id);

		referred.delete(id);

		const exercise = await exercises.find(id);
		expect(exercise).toMatchObject({ archived: true });
		expect(exercises.actionFor(exercise!)).toBe('restore');
		expect(await exercises.remove(id)).toEqual({
			ok: false,
			problem: 'This Exercise is archived. Restore it first.'
		});
		expect(await exercises.find(id)).toMatchObject({ archived: true });
	});

	it('restores an archived Exercise, writing archived = false and deleted = false', async () => {
		const referred = new Set<string>();
		const { exercises } = await library(referred);
		const id = await added(exercises);
		referred.add(id);
		await exercises.archive(id);

		await exercises.restore(id);

		const exercise = await exercises.find(id);
		expect(exercise).toMatchObject({ name: 'Belt Squat', archived: false });
		expect(exercises.actionFor(exercise!)).toBe('archive');
	});

	it('restore also undoes a delete', async () => {
		const { store, exercises } = await library();
		const id = await added(exercises);
		await store.remove(EXERCISE.name, id);

		await exercises.restore(id);

		expect(await exercises.find(id)).toMatchObject({ name: 'Belt Squat', archived: false });
	});

	it('refuses to edit an archived Exercise, and writes nothing', async () => {
		const referred = new Set<string>();
		const { exercises } = await library(referred);
		const id = await added(exercises);
		referred.add(id);
		await exercises.archive(id);

		expect(await exercises.edit(id, { ...draft, name: 'Hack Squat' })).toEqual({
			ok: false,
			problem: 'This Exercise is archived. Restore it first.'
		});
		expect(await exercises.find(id)).toMatchObject({ name: 'Belt Squat', archived: true });
	});

	it('says so when Restore worked', async () => {
		const referred = new Set<string>();
		const { exercises } = await library(referred);
		const id = await added(exercises);
		referred.add(id);
		await exercises.archive(id);

		expect(await exercises.restore(id)).toEqual({ ok: true });
	});

	it('refuses to restore an Exercise that is not archived, and writes nothing', async () => {
		const { store, exercises } = await library();
		const id = await added(exercises);
		const before = await store.read(EXERCISE.name);

		expect(await exercises.restore(id)).toEqual({
			ok: false,
			problem: 'This Exercise is not archived.'
		});
		expect(await store.read(EXERCISE.name)).toEqual(before);
	});
});

describe('a deleted Exercise that something refers to', () => {
	// As after a sync: another Device deleted it while this one started to use it offline.
	async function deletedButUsed() {
		const referred = new Set<string>();
		const { store, exercises } = await library(referred);
		const id = await added(exercises);
		await exercises.remove(id);
		referred.add(id);
		return { store, exercises, referred, id };
	}

	it('shows as Archived, with only Restore', async () => {
		const { exercises, id } = await deletedButUsed();

		const exercise = await exercises.find(id);
		expect(exercise).toEqual({
			id,
			name: 'Belt Squat',
			primaryMuscle: 'quads',
			secondaryMuscles: [],
			timed: false,
			archived: true
		});
		expect(exercises.actionFor(exercise!)).toBe('restore');
	});

	it('keeps its name taken', async () => {
		const { exercises } = await deletedButUsed();

		expect(await exercises.add(draft)).toEqual({
			ok: false,
			problem: 'Another Exercise already has this name. Names must be unique.'
		});
	});

	it('comes back on Restore, and stays when its references go', async () => {
		const { exercises, referred, id } = await deletedButUsed();
		expect(await exercises.find(id)).toMatchObject({ archived: true });

		await exercises.restore(id);
		referred.delete(id);

		expect(await exercises.find(id)).toMatchObject({ name: 'Belt Squat', archived: false });
	});

	it('is hidden again when nothing refers to it any more', async () => {
		const { exercises, referred, id } = await deletedButUsed();
		const other = await added(exercises, { name: 'Hack Squat' });
		expect((await exercises.list()).map((exercise) => exercise.id)).toEqual([id, other]);

		referred.delete(id);

		expect((await exercises.list()).map((exercise) => exercise.id)).toEqual([other]);
	});
});

describe('reading Exercises', () => {
	it('lists them A–Z by name, ignoring case', async () => {
		const { exercises } = await library();
		for (const name of ['dumbbell Curl', 'Cable Fly', 'Barbell Row', 'Dumbbell Bench Press']) {
			await exercises.add({ ...draft, name });
		}

		expect((await exercises.list()).map((exercise) => exercise.name)).toEqual([
			'Barbell Row',
			'Cable Fly',
			'Dumbbell Bench Press',
			'dumbbell Curl'
		]);
	});

	it('shows a synced record with missing or unknown values safely', async () => {
		const { store, exercises } = await library();
		const id = '0193b3a0-0000-7000-8000-0000000000e1';
		// As another app version might have written it, straight to the store.
		await store.write(EXERCISE.name, id, {
			name: 42,
			primaryMuscle: 'neck',
			secondaryMuscles: ['glutes', 'neck'],
			timed: 'yes',
			archived: true
		});
		await store.write(EXERCISE.name, '0193b3a0-0000-7000-8000-0000000000e2', { timed: false });

		expect(await exercises.list()).toEqual([
			{
				id,
				name: '',
				primaryMuscle: undefined,
				secondaryMuscles: ['glutes'],
				timed: false,
				archived: true
			},
			{
				id: '0193b3a0-0000-7000-8000-0000000000e2',
				name: '',
				primaryMuscle: undefined,
				secondaryMuscles: [],
				timed: false,
				archived: false
			}
		]);
	});

	it('lists two Exercises with the same name, as after a sync, the later one as "(2)"', async () => {
		const { store, exercises } = await library();
		const ids = ['0193b3a0-0000-7000-8000-0000000000f2', '0193b3a0-0000-7000-8000-0000000000f1'];
		for (const id of ids) await store.write(EXERCISE.name, id, { name: 'Plank' });

		expect((await exercises.list()).map(({ id, name }) => [id, name])).toEqual([
			[ids[0], 'Plank'],
			[ids[1], 'Plank (2)']
		]);
	});

	it('lists two Exercises with no name yet, as after a sync, in id order', async () => {
		const { store, exercises } = await library();
		const ids = ['0193b3a0-0000-7000-8000-0000000000f2', '0193b3a0-0000-7000-8000-0000000000f1'];
		for (const id of ids) await store.write(EXERCISE.name, id, { timed: true });

		expect((await exercises.list()).map((exercise) => exercise.id)).toEqual([...ids].reverse());
	});

	it('finds one Exercise by its id, or nothing', async () => {
		const { exercises } = await library();
		const added = await exercises.add(draft);

		expect(await exercises.find(added.ok ? added.id : '')).toMatchObject({ name: 'Belt Squat' });
		expect(await exercises.find('0193b3a0-0000-7000-8000-000000000000')).toBeUndefined();
	});

	it('updates the live list after an add', async () => {
		const { exercises } = await library();
		const live = exercises.live();
		const seen: (string[] | undefined)[] = [];
		const stop = live.subscribe((list) => seen.push(list?.map((exercise) => exercise.name)));
		await expect.poll(() => seen.at(-1)).toEqual([]);

		await exercises.add(draft);

		await expect.poll(() => get(live)).toMatchObject([{ name: 'Belt Squat' }]);
		stop();
	});
});

const named = (...names: string[]): Exercise[] =>
	names.map((name, index) => ({
		id: String(index),
		name,
		primaryMuscle: 'chest',
		secondaryMuscles: [],
		timed: false,
		archived: false
	}));

describe('byFirstLetter', () => {
	it('groups a list under the upper-case first letter of each name, in list order', () => {
		const groups = byFirstLetter(named('Arnold Press', 'ab Wheel', 'Bench Press', 'Calf Raise'));

		expect(groups.map(([letter, list]) => [letter, list.map((e) => e.name)])).toEqual([
			['A', ['Arnold Press', 'ab Wheel']],
			['B', ['Bench Press']],
			['C', ['Calf Raise']]
		]);
	});

	it('gives nothing for no Exercises', () => {
		expect(byFirstLetter([])).toEqual([]);
	});
});

describe('nameContains', () => {
	const list = named('Barbell Bench Press', 'Dumbbell Bench Press', 'Cable Fly');

	it.each([
		['bench', ['Barbell Bench Press', 'Dumbbell Bench Press']],
		['  BELL   bench ', ['Barbell Bench Press', 'Dumbbell Bench Press']],
		['fly', ['Cable Fly']],
		['squat', []]
	])('%j keeps the Exercises whose name contains it, ignoring case', (query, names) => {
		expect(nameContains(list, query).map((e) => e.name)).toEqual(names);
	});
});

describe('editing an Exercise', () => {
	async function withOne(change: Partial<ExerciseDraft> = {}) {
		const made = await library();
		const added = await made.exercises.add({ ...draft, ...change });
		if (!added.ok) throw new Error(added.problem);
		return { ...made, id: added.id };
	}

	it('changes the name, primary and secondary Muscles, and Logged as', async () => {
		const { exercises, id } = await withOne({ secondaryMuscles: ['glutes'] });

		const result = await exercises.edit(id, {
			name: '  Hack   Squat ',
			primaryMuscle: 'glutes',
			secondaryMuscles: ['quads', 'adductors'],
			timed: true
		});

		expect(result).toEqual({ ok: true });
		expect(await exercises.list()).toEqual([
			{
				id,
				name: 'Hack Squat',
				primaryMuscle: 'glutes',
				secondaryMuscles: ['quads', 'adductors'],
				timed: true,
				archived: false
			}
		]);
	});

	it.each(['Pec Deck', 'pec deck', '  PEC   deck '])(
		'blocks renaming to %j when another Exercise is named Pec Deck, and changes nothing',
		async (name) => {
			const { exercises, id } = await withOne();
			await exercises.add({ ...draft, name: 'Pec Deck', primaryMuscle: 'chest' });

			const result = await exercises.edit(id, { ...draft, name, primaryMuscle: 'glutes' });

			expect(result).toEqual({
				ok: false,
				problem: 'Another Exercise already has this name. Names must be unique.'
			});
			expect(await exercises.find(id)).toMatchObject({
				name: 'Belt Squat',
				primaryMuscle: 'quads'
			});
		}
	);

	it.each(['Belt Squat', 'BELT squat', ' belt  Squat '])(
		'allows renaming to its own name %j, in another case',
		async (name) => {
			const { exercises, id } = await withOne();

			expect(await exercises.edit(id, { ...draft, name })).toEqual({ ok: true });
			expect((await exercises.find(id))?.name).toBe(normalizeName(name));
		}
	);

	it.each([
		{ why: 'an empty name', change: { name: '   ' }, problem: 'Name the Exercise.' },
		{
			why: 'no primary Muscle',
			change: { primaryMuscle: undefined },
			problem: 'Pick a primary Muscle.'
		},
		{
			why: 'a primary Muscle that is also secondary',
			change: { primaryMuscle: 'glutes', secondaryMuscles: ['glutes'] },
			problem: "The primary Muscle can't also be a secondary Muscle."
		},
		{
			why: 'a secondary Muscle that is not in the list',
			change: { secondaryMuscles: ['neck'] },
			problem: 'Pick secondary Muscles from the list.'
		}
	] as const)('refuses $why, and changes nothing', async ({ change, problem }) => {
		const { exercises, id } = await withOne();

		const result = await exercises.edit(id, {
			...draft,
			name: 'Hack Squat',
			...(change as Partial<ExerciseDraft>)
		});

		expect(result).toEqual({ ok: false, problem });
		expect(await exercises.find(id)).toMatchObject({ name: 'Belt Squat', primaryMuscle: 'quads' });
	});

	it('refuses an Exercise that is not shown, and writes nothing', async () => {
		const { store, exercises, id } = await withOne();
		await store.remove(EXERCISE.name, id);
		await exercises.add({ ...draft, name: 'Hack Squat' });
		await exercises.add({ ...draft, name: 'Leg Press' });

		expect(await exercises.edit(id, { ...draft, name: 'Hack Squat' })).toEqual({
			ok: false,
			problem: 'This Exercise is not on this Device.'
		});
		expect((await exercises.list()).map((exercise) => exercise.name)).toEqual([
			'Hack Squat',
			'Leg Press'
		]);
	});

	it.each([
		{ why: 'nothing changed', change: {}, sent: 0 },
		{ why: 'the same name with other spaces', change: { name: ' Belt  Squat ' }, sent: 0 },
		{
			why: 'the same secondary Muscles in another order',
			change: { secondaryMuscles: ['adductors', 'glutes'] },
			sent: 0
		},
		{ why: 'only the name changed', change: { name: 'Hack Squat' }, sent: 1 },
		{ why: 'only the primary Muscle changed', change: { primaryMuscle: 'hamstrings' }, sent: 1 },
		{ why: 'a secondary Muscle was taken off', change: { secondaryMuscles: ['glutes'] }, sent: 1 },
		{
			why: 'a secondary Muscle was swapped',
			change: { secondaryMuscles: ['glutes', 'abductors'] },
			sent: 1
		},
		{ why: 'only Logged as changed', change: { timed: true }, sent: 1 },
		{ why: 'the name and Logged as changed', change: { name: 'Hack Squat', timed: true }, sent: 2 }
	] as const)('writes $sent change(s) when $why', async ({ change, sent }) => {
		const start: ExerciseDraft = { ...draft, secondaryMuscles: ['glutes', 'adductors'] };
		const { store, exercises, id } = await withOne(start);
		const progress = store.progress;
		const stop = progress.subscribe(() => {});
		// The add waits as one change per field.
		await expect.poll(() => get(progress).waiting).toBe(5);

		const result = await exercises.edit(id, { ...start, ...(change as Partial<ExerciseDraft>) });

		expect(result).toEqual({ ok: true });
		await expect.poll(() => get(progress).waiting).toBe(5 + sent);
		await new Promise((resolve) => setTimeout(resolve, 20));
		expect(get(progress).waiting).toBe(5 + sent);
		stop();
	});
});

describe('the Logged as lock', () => {
	/** An Exercise library whose Device holds made-up logged Sets of `setsOf` Exercises. */
	async function withSets(setsOf: (id: string) => string[]) {
		const { store, exercises: plain } = await library();
		const added = await plain.add(draft);
		if (!added.ok) throw new Error(added.problem);
		const id = added.id;
		const exercises = exerciseLibrary(store, {
			loggedSets: () => Promise.resolve(setsOf(id).map((exerciseId) => ({ exerciseId })))
		});
		return { exercises, id };
	}

	it("can't change when the Exercise has logged Sets, and nothing changes", async () => {
		const { exercises, id } = await withSets((id) => [id]);

		expect(await exercises.hasLoggedSets(id)).toBe(true);
		expect(await exercises.edit(id, { ...draft, name: 'Hack Squat', timed: true })).toEqual({
			ok: false,
			problem: "Logged as can't change: this Exercise has logged Sets."
		});
		expect(await exercises.find(id)).toMatchObject({ name: 'Belt Squat', timed: false });
	});

	it('still lets the rest change when Logged as stays the same', async () => {
		const { exercises, id } = await withSets((id) => [id]);

		expect(await exercises.edit(id, { ...draft, name: 'Hack Squat' })).toEqual({ ok: true });
		expect(await exercises.find(id)).toMatchObject({ name: 'Hack Squat', timed: false });
	});

	it('can change when no Sets are logged, even when other Exercises have some', async () => {
		const other = '0193b3a0-0000-7000-8000-0000000000aa';
		const { exercises, id } = await withSets(() => [other]);

		expect(await exercises.hasLoggedSets(id)).toBe(false);
		expect(await exercises.edit(id, { ...draft, timed: true })).toEqual({ ok: true });
		expect(await exercises.find(id)).toMatchObject({ timed: true });
	});

	it('finds no logged Sets in this slice, so Logged as can always change', async () => {
		const { exercises } = await library();
		const added = await exercises.add(draft);
		const id = added.ok ? added.id : '';

		expect(await exercises.hasLoggedSets(id)).toBe(false);
		expect(await exercises.edit(id, { ...draft, timed: true })).toEqual({ ok: true });
	});
});
