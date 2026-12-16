// The "(2)" safety rule: two Exercises with the same name, as after a sync, through the
// Exercise module on the Device store with an in-memory IndexedDB. The store's writes stand
// in for changes pulled from other Devices; each write has a later clock than the one before.
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { openStore } from '#lib/sync/store.js';
import {
	EXERCISE,
	NAME_TAKEN,
	draftOf,
	draftProblem,
	exerciseLibrary,
	sameName,
	exerciseSafetyRule
} from './exercises.js';

/** A library on a fresh store, with no starter Exercises. `referred` stands in for later slices. */
async function library(referred: ReadonlySet<string> = new Set()) {
	const store = await openStore({
		indexedDB: new IDBFactory(),
		IDBKeyRange,
		recordTypes: [{ ...EXERCISE, starting: [] }],
		fetch: () => Promise.reject(new Error('offline')),
		safetyRules: { exercise: exerciseSafetyRule((id) => referred.has(id)) }
	});
	return { store, exercises: exerciseLibrary(store, { isReferredTo: (id) => referred.has(id) }) };
}

// Ids in the reverse of the order the tests name them, so id order never decides.
const [A, B, C, D] = [
	'0193b3a0-0000-7000-8000-0000000000f4',
	'0193b3a0-0000-7000-8000-0000000000f3',
	'0193b3a0-0000-7000-8000-0000000000f2',
	'0193b3a0-0000-7000-8000-0000000000f1'
];

const plank = { primaryMuscle: 'abs', secondaryMuscles: [], timed: true, archived: false };

describe('the "(2)" rule', () => {
	it('shows the Exercise whose name was set later as "Name (2)", the next as "(3)"', async () => {
		const { store, exercises } = await library();
		await store.write(EXERCISE.name, A, { name: 'Plank', ...plank });
		await store.write(EXERCISE.name, B, { name: 'plank', ...plank });
		await store.write(EXERCISE.name, C, { name: 'Plank', ...plank });
		await store.write(EXERCISE.name, D, { name: 'Side Plank', ...plank });

		expect(
			(await exercises.list()).map(({ id, name, storedName }) => ({ id, name, storedName }))
		).toEqual([
			{ id: A, name: 'Plank', storedName: undefined },
			{ id: B, name: 'plank (2)', storedName: 'plank' },
			{ id: C, name: 'Plank (3)', storedName: 'Plank' },
			{ id: D, name: 'Side Plank', storedName: undefined }
		]);
	});

	it('goes by when the name was set, not by when the Exercise was added', async () => {
		const { store, exercises } = await library();
		await store.write(EXERCISE.name, A, { name: 'Plank', ...plank });
		await store.write(EXERCISE.name, B, { name: 'Plank', ...plank });
		await store.write(EXERCISE.name, A, { name: 'Side Plank' });
		await store.write(EXERCISE.name, A, { name: 'Plank' });
		// A change of another field does not move the name's clock.
		await store.write(EXERCISE.name, B, { timed: false });

		expect((await exercises.list()).map(({ id, name }) => ({ id, name }))).toEqual([
			{ id: B, name: 'Plank' },
			{ id: A, name: 'Plank (2)' }
		]);
	});

	it('is only shown: the stored records keep the stored name', async () => {
		const indexedDB = new IDBFactory();
		const open = (safetyRules = {}) =>
			openStore({
				indexedDB,
				IDBKeyRange,
				recordTypes: [{ ...EXERCISE, starting: [] }],
				fetch: () => Promise.reject(new Error('offline')),
				safetyRules
			});
		const store = await open({ exercise: exerciseSafetyRule(() => false) });
		await store.write(EXERCISE.name, A, { name: 'Plank', ...plank });
		await store.write(EXERCISE.name, B, { name: 'Plank', ...plank });
		expect((await store.read(EXERCISE.name)).map((record) => record.name)).toEqual([
			'Plank (2)',
			'Plank'
		]);
		store.close();

		const withoutRule = await open();
		expect((await withoutRule.read(EXERCISE.name)).map((record) => record.name)).toEqual([
			'Plank',
			'Plank'
		]);
		withoutRule.close();
	});

	it('goes away from the other one when either is renamed', async () => {
		const { store, exercises } = await library();
		await store.write(EXERCISE.name, A, { name: 'Plank', ...plank });
		await store.write(EXERCISE.name, B, { name: 'Plank', ...plank });

		expect(await exercises.edit(A, { ...plank, name: 'RKC Plank', primaryMuscle: 'abs' })).toEqual({
			ok: true
		});

		expect(
			(await exercises.list()).map(({ id, name, storedName }) => ({ id, name, storedName }))
		).toEqual([
			{ id: B, name: 'Plank', storedName: undefined },
			{ id: A, name: 'RKC Plank', storedName: undefined }
		]);
	});

	it('counts Archived Exercises and deleted ones shown as Archived, not hidden deleted ones', async () => {
		const { store, exercises } = await library(new Set([C]));
		await store.write(EXERCISE.name, A, { name: 'Plank', ...plank });
		await store.write(EXERCISE.name, B, { name: 'Plank', ...plank, archived: true });
		await store.write(EXERCISE.name, C, { name: 'Plank', ...plank });
		await store.write(EXERCISE.name, D, { name: 'Plank', ...plank });
		await store.remove(EXERCISE.name, C);
		await store.remove(EXERCISE.name, A);

		expect(
			(await exercises.list()).map(({ id, name, archived }) => ({ id, name, archived }))
		).toEqual([
			{ id: B, name: 'Plank', archived: true },
			{ id: C, name: 'Plank (2)', archived: true },
			{ id: D, name: 'Plank (3)', archived: false }
		]);
	});

	it('leaves Exercises with no name as they are', async () => {
		const { store, exercises } = await library();
		await store.write(EXERCISE.name, A, { timed: true });
		await store.write(EXERCISE.name, B, { timed: true });

		expect((await exercises.list()).map(({ name, storedName }) => [name, storedName])).toEqual([
			['', undefined],
			['', undefined]
		]);
	});
});

describe('editing a "(2)" Exercise', () => {
	it('starts from the stored name, which clashes and blocks saving until it is unique', async () => {
		const { store, exercises } = await library();
		await store.write(EXERCISE.name, A, { name: 'Plank', ...plank });
		await store.write(EXERCISE.name, B, {
			name: 'Plank',
			...plank,
			secondaryMuscles: ['obliques']
		});

		const shown = await exercises.find(B);
		expect(shown).toMatchObject({ name: 'Plank (2)', storedName: 'Plank' });
		const start = draftOf(shown!);
		expect(start).toEqual({
			name: 'Plank',
			primaryMuscle: 'abs',
			secondaryMuscles: ['obliques'],
			timed: true
		});
		const others = (await exercises.list()).filter((exercise) => exercise.id !== B);
		expect(draftProblem(start, others)).toBe(NAME_TAKEN);
		expect(await exercises.edit(B, { ...start, timed: false })).toEqual({
			ok: false,
			problem: NAME_TAKEN
		});
		expect(await exercises.find(B)).toMatchObject({ name: 'Plank (2)', timed: true });

		expect(draftProblem({ ...start, name: 'Weighted Plank' }, others)).toBeUndefined();
		expect(await exercises.edit(B, { ...start, name: 'Weighted Plank' })).toEqual({ ok: true });
		expect(await exercises.find(B)).toEqual({
			...plank,
			id: B,
			name: 'Weighted Plank',
			secondaryMuscles: ['obliques']
		});
		expect(await exercises.find(A)).toEqual({ ...plank, id: A, name: 'Plank' });
		// No stored name on an Exercise the "(2)" rule shows plain.
		expect(await exercises.find(A)).not.toHaveProperty('storedName');
	});
});

describe('a name the "(2)" rule shows', () => {
	/** Two Exercises named Plank, as after a sync: B shows as "Plank (2)". */
	async function twoPlanks() {
		const made = await library();
		await made.store.write(EXERCISE.name, A, { name: 'Plank', ...plank });
		await made.store.write(EXERCISE.name, B, { name: 'Plank', ...plank });
		return made;
	}

	it('is taken: adding it is blocked, in any case and with extra spaces', async () => {
		const { exercises } = await twoPlanks();

		for (const name of ['Plank (2)', '  plank   (2) ']) {
			expect(await exercises.add({ ...plank, primaryMuscle: 'abs', name })).toEqual({
				ok: false,
				problem: NAME_TAKEN
			});
		}
		expect(sameName('plank (2)', await exercises.list())).toMatchObject({ id: B });
	});

	it('is taken when renaming another Exercise to it', async () => {
		const { exercises } = await twoPlanks();
		const start = draftOf((await exercises.find(A))!);

		expect(await exercises.edit(A, { ...start, name: 'Plank (2)' })).toEqual({
			ok: false,
			problem: NAME_TAKEN
		});
	});

	it('is taken when saving it as the stored name of the Exercise it shows on', async () => {
		const { exercises } = await twoPlanks();
		const shown = (await exercises.find(B))!;
		const others = (await exercises.list()).filter((exercise) => exercise.id !== B);
		const draft = { ...draftOf(shown), name: 'Plank (2)' };

		expect(draftProblem(draft, others, shown)).toBe(NAME_TAKEN);
		expect(sameName('Plank (2)', others, shown)).toBe(shown);
		expect(await exercises.edit(B, draft)).toEqual({ ok: false, problem: NAME_TAKEN });
		expect(await exercises.find(B)).toMatchObject({ name: 'Plank (2)', storedName: 'Plank' });
	});

	it('stays free on an Exercise the rule shows plain', async () => {
		const { exercises } = await twoPlanks();
		const shown = (await exercises.find(A))!;
		const others = (await exercises.list()).filter((exercise) => exercise.id !== A);

		expect(sameName('Plank', others, shown)).toMatchObject({ id: B });
		expect(sameName('Side Plank', others, shown)).toBeUndefined();
	});
});
