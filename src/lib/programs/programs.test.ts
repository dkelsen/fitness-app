import { Dexie } from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { librarySafetyRule } from '#lib/exercises/exercises.js';
import { openStore } from '#lib/sync/store.js';
import {
	PROGRAM,
	WORKOUT_DAY,
	draftProblems,
	factsLine,
	programCount,
	programLibrary,
	type Program
} from './programs.js';

Dexie.dependencies.indexedDB ??= new IDBFactory();
Dexie.dependencies.IDBKeyRange ??= IDBKeyRange;

async function open() {
	const logged = new Set<string>();
	const cycles = new Set<string>();
	const store = await openStore({
		indexedDB: new IDBFactory(),
		IDBKeyRange,
		recordTypes: [PROGRAM, WORKOUT_DAY],
		safetyRules: { [PROGRAM.name]: librarySafetyRule((id) => logged.has(id)) }
	});
	const programs = programLibrary(store, {
		hasLoggedData: (id) => logged.has(id),
		isCycleRunning: (id) => cycles.has(id)
	});
	async function create(name: string, perWeek = 4) {
		const created = await programs.create({ name, perWeek });
		if (!created.ok) throw new Error(created.problem);
		return created.id;
	}
	return { store, programs, logged, cycles, create };
}

const program = (fields: Partial<Program>): Program => ({
	id: 'p',
	name: 'Push Pull Legs',
	perWeek: 4,
	archived: false,
	workoutDays: 1,
	cycleRunning: false,
	...fields
});

describe('the facts of a Program', () => {
	it('count Workout Days in the plural from 2, and put "Cycle running" first', () => {
		expect(factsLine(program({ workoutDays: 2, perWeek: 3 }))).toBe('2 Workout Days · 3 per week');
		expect(factsLine(program({ cycleRunning: true }))).toBe(
			'Cycle running · 1 Workout Day · 4 per week'
		);
	});

	it('count Programs in the plural from 2', () => {
		expect([programCount(1), programCount(2)]).toEqual(['1 Program', '2 Programs']);
	});
});

describe('the problems of a Program draft', () => {
	it('give each field its own problem', () => {
		expect(draftProblems({ name: ' ', perWeek: 9 }, [])).toEqual({
			name: 'Enter a name.',
			perWeek: 'Enter 1 to 7 Workout Days.'
		});
	});

	it('refuse a per week that is not a whole number', () => {
		expect(draftProblems({ name: 'Full Body', perWeek: 2.5 }, [])).toEqual({
			perWeek: 'Enter 1 to 7 Workout Days.'
		});
	});

	it('have no problem for a good draft', () => {
		expect(draftProblems({ name: 'Full Body', perWeek: 3 }, [])).toEqual({});
	});
});

describe('the Program library', () => {
	it('saves the name with its extra spaces removed', async () => {
		const { programs, create } = await open();
		const id = await create('  Push   Pull Legs ');
		expect(await programs.find(id)).toMatchObject({ name: 'Push Pull Legs', perWeek: 4 });
	});

	it('shows when a Cycle runs on a Program', async () => {
		const { programs, cycles, create } = await open();
		const id = await create('Push Pull Legs');
		cycles.add(id);
		expect(await programs.find(id)).toMatchObject({ cycleRunning: true });
	});

	it('refuses to archive a Program with nothing logged', async () => {
		const { programs, create } = await open();
		const id = await create('Push Pull Legs');
		expect(await programs.archive(id)).toEqual({
			ok: false,
			problem: 'Nothing is logged against this Program. Delete it instead.'
		});
		expect(await programs.find(id)).toMatchObject({ archived: false });
	});

	it('refuses to delete or edit an Archived Program, naming it', async () => {
		const { programs, logged, create } = await open();
		const id = await create('Old Split');
		logged.add(id);
		await programs.archive(id);
		const problem = 'Old Split is archived. Restore it to make changes.';
		expect(await programs.remove(id)).toEqual({ ok: false, problem });
		expect(await programs.edit(id, { name: 'New Split', perWeek: 4 })).toEqual({
			ok: false,
			problem
		});
	});

	it('refuses to restore a Program that is not Archived', async () => {
		const { programs, create } = await open();
		const id = await create('Push Pull Legs');
		expect(await programs.restore(id)).toEqual({
			ok: false,
			problem: 'Push Pull Legs is not Archived.'
		});
	});

	it('archives the Program again on Undo of a restore', async () => {
		const { programs, logged, create } = await open();
		const id = await create('Old Split');
		logged.add(id);
		await programs.archive(id);
		await programs.restore(id);
		expect(await programs.undoRestore(id)).toEqual({ ok: true });
		expect(await programs.find(id)).toMatchObject({ archived: true });
		expect(programs.actionFor((await programs.find(id))!)).toBe('restore');
	});

	it('refuses to edit a Program that is not on this Device', async () => {
		const { programs } = await open();
		expect(
			await programs.edit('0193b3a0-0000-7000-8000-000000000001', {
				name: 'Full Body',
				perWeek: 3
			})
		).toEqual({ ok: false, problem: 'This Program is not on this Device.' });
	});

	it('saves a new name and per week', async () => {
		const { programs, create } = await open();
		const id = await create('Push Pull Legs');
		expect(await programs.edit(id, { name: ' PPL ', perWeek: 5 })).toEqual({ ok: true });
		expect(await programs.find(id)).toMatchObject({ name: 'PPL', perWeek: 5 });
	});

	it('lists Workout Days in their sort-key order, only for their Program', async () => {
		const { store, programs, create } = await open();
		const id = await create('Push Pull Legs');
		const other = await create('Upper Lower');
		await store.write(WORKOUT_DAY.name, '0193b3a0-0000-7000-8000-000000000003', {
			programId: id,
			name: 'Legs',
			sortKey: 'x'
		});
		await store.write(WORKOUT_DAY.name, '0193b3a0-0000-7000-8000-000000000002', {
			programId: id,
			name: 'Pull',
			sortKey: 'x'
		});
		expect((await programs.workoutDays(id)).map((day) => day.name)).toEqual([
			'Day 1',
			'Pull',
			'Legs'
		]);
		expect((await programs.workoutDays(other)).map((day) => day.name)).toEqual(['Day 1']);
		expect(await programs.find(id)).toMatchObject({ workoutDays: 3 });
	});

	it('orders Programs with the same sort key by id', async () => {
		const { store, programs } = await open();
		const [first, second] = [
			'0193b3a0-0000-7000-8000-000000000001',
			'0193b3a0-0000-7000-8000-000000000002'
		];
		await store.write(PROGRAM.name, second, { name: 'Upper Lower', perWeek: 4, sortKey: 'V' });
		await store.write(PROGRAM.name, first, { name: 'Full Body', perWeek: 3, sortKey: 'V' });
		expect((await programs.list()).map((shown) => shown.id)).toEqual([first, second]);
	});

	it('shows a Program with no stored per week or name as 0 and empty', async () => {
		const { store, programs } = await open();
		const id = '0193b3a0-0000-7000-8000-000000000001';
		await store.write(PROGRAM.name, id, { archived: false });
		expect(await programs.find(id)).toEqual(program({ id, name: '', perWeek: 0, workoutDays: 0 }));
	});

	it('keeps the live lists up to date', async () => {
		const { programs, create } = await open();
		let shown: string[] | undefined;
		const stop = programs.live().subscribe((list) => (shown = list?.map(({ name }) => name)));
		const id = await create('Push Pull Legs');
		await expect.poll(() => shown).toEqual(['Push Pull Legs']);
		let days: string[] | undefined;
		const stopDays = programs
			.liveWorkoutDays(id)
			.subscribe((list) => (days = list?.map(({ name }) => name)));
		await expect.poll(() => days).toEqual(['Day 1']);
		stop();
		stopDays();
	});
});
