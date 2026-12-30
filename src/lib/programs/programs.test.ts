import { Dexie } from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it, vi } from 'vitest';
import { deviceSafetyRules } from '#lib/device-records.js';
import { EXERCISE } from '#lib/exercises/exercises.js';
import { catalogueId, TEST_EXERCISES } from '#lib/testing/exercise-catalogue.js';
import { failStorageAfterRecords } from '#lib/testing/failing-storage.js';
import { TEST_RECORD_TYPES, sourcesOf } from '#lib/testing/program-world.js';
import { openStore } from '#lib/sync/store.js';
import {
	PRESCRIPTION,
	PROGRAM,
	SAVE_FAILED,
	WORKOUT_DAY,
	canAddWorkoutDay,
	draftProblems,
	nextWorkoutDayName,
	planOf,
	prescriptionMenu,
	factsLine,
	inSupersets,
	programCount,
	programLibrary,
	workoutDayMenu,
	type Program
} from './programs.js';

Dexie.dependencies.indexedDB ??= new IDBFactory();
Dexie.dependencies.IDBKeyRange ??= IDBKeyRange;

async function open() {
	const logged = new Set<string>();
	const cycles = new Set<string>();
	const sources = {
		loggedProgramIds: () => Promise.resolve(logged),
		runningPrograms: () => Promise.resolve(new Map([...cycles].map((id) => [id, undefined])))
	};
	const store = await openStore({
		indexedDB: new IDBFactory(),
		IDBKeyRange,
		recordTypes: TEST_RECORD_TYPES,
		safetyRules: deviceSafetyRules(sources)
	});
	const programs = programLibrary(store);
	async function create(name: string, perWeek = 4) {
		const created = await programs.create({ name, perWeek });
		if (!created.ok) throw new Error(created.problem);
		return created.id;
	}
	return { store, programs, logged, cycles, create };
}

const names = (days: { name: string }[]) => days.map((day) => day.name);

async function rotation(dayNames: string[], tie?: string) {
	const opened = await open();
	const id = await opened.create('Push Pull Legs');
	const [first] = await opened.programs.workoutDays(id);
	await opened.programs.renameWorkoutDay(first.id, dayNames[0]);
	for (const [at, name] of dayNames.slice(1).entries()) {
		if (tie === undefined) await opened.programs.addWorkoutDay(id, name);
		else
			await opened.store.write(WORKOUT_DAY.name, `0193b3a0-0000-7000-8000-00000000000${at}`, {
				programId: id,
				name,
				sortKey: tie
			});
	}
	const idOf = async (name: string) =>
		(await opened.programs.workoutDays(id)).find((day) => day.name === name)!.id;
	const shown = async () => names(await opened.programs.workoutDays(id));
	return { ...opened, id, idOf, shown };
}

const program = (fields: Partial<Program>): Program => ({
	id: 'p',
	name: 'Push Pull Legs',
	perWeek: 4,
	archived: false,
	workoutDays: 1,
	cycleRunning: false,
	logged: false,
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

	it('hides the Workout Days and Prescriptions of a deleted Program', async () => {
		const { programs, store, create } = await open();
		const id = await create('Push Pull Legs');
		const kept = await create('Upper Lower');
		const [day] = await programs.workoutDays(id);
		await programs.addPrescriptions(day, [catalogueId('Barbell Bench Press')]);
		await programs.remove(id);
		const days = await store.read(WORKOUT_DAY.name);
		expect(days.map((shown) => shown.programId)).toEqual([kept]);
		expect(await store.read(PRESCRIPTION.name)).toEqual([]);
	});

	it('keeps the Workout Days of a deleted Program that has logged Sets', async () => {
		const { programs, store, logged, create } = await open();
		const id = await create('Push Pull Legs');
		const [day] = await programs.workoutDays(id);
		await programs.addPrescriptions(day, [catalogueId('Barbell Bench Press')]);
		logged.add(id);
		await store.remove(PROGRAM.name, id);
		expect(await programs.find(id)).toMatchObject({ archived: true, workoutDays: 1 });
		expect((await store.read(WORKOUT_DAY.name)).map((shown) => shown.id)).toEqual([day.id]);
		expect(await store.read(PRESCRIPTION.name)).toHaveLength(1);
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

	it('lists Workout Days in their Rotation, only for their Program', async () => {
		const { programs, create } = await open();
		const id = await create('Push Pull Legs');
		const other = await create('Upper Lower');
		await programs.addWorkoutDay(id, 'Pull');
		await programs.addWorkoutDay(id, '  Legs ');
		expect(names(await programs.workoutDays(id))).toEqual(['Day 1', 'Pull', 'Legs']);
		expect(names(await programs.workoutDays(other))).toEqual(['Day 1']);
		expect(await programs.find(id)).toMatchObject({ workoutDays: 3 });
	});

	it('works with no logged Sets or Cycles to ask about', async () => {
		const store = await openStore({
			indexedDB: new IDBFactory(),
			IDBKeyRange,
			recordTypes: TEST_RECORD_TYPES,
			safetyRules: deviceSafetyRules(sourcesOf(new Set()))
		});
		const programs = programLibrary(store);
		const created = await programs.create({ name: 'Full Body', perWeek: 3 });
		if (!created.ok) throw new Error(created.problem);
		expect(await programs.find(created.id)).toMatchObject({ cycleRunning: false });
		expect(await programs.remove(created.id)).toEqual({ ok: true });
		expect(await programs.list()).toEqual([]);
	});

	it('refuses a store that does not say what is logged or running', async () => {
		const store = await openStore({
			indexedDB: new IDBFactory(),
			IDBKeyRange,
			recordTypes: [{ ...EXERCISE, starting: TEST_EXERCISES }, PROGRAM, WORKOUT_DAY, PRESCRIPTION]
		});
		await store.write(PROGRAM.name, '0193b3a0-0000-7000-8000-00000000000c', { name: 'Full Body' });
		await expect(programLibrary(store).list()).rejects.toThrow(
			'Open the store with programSafetyRules.'
		);
	});

	it('deletes nothing and says so when the Program is already gone', async () => {
		const { programs, create } = await open();
		const id = await create('Full Body');
		expect(await programs.remove('0193b3a0-0000-7000-8000-00000000000c')).toEqual({ ok: true });
		expect((await programs.list()).map((shown) => shown.id)).toEqual([id]);
	});

	it('puts a new Program after all others, also after a duplicate', async () => {
		const { programs, create } = await open();
		const first = await create('Full Body');
		await create('Upper Lower');
		await programs.duplicate(first);
		await create('Push Pull Legs');
		expect((await programs.list()).map((shown) => shown.name)).toEqual([
			'Full Body',
			'Full Body (copy)',
			'Upper Lower',
			'Push Pull Legs'
		]);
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

describe('the Workout Days of a Program', () => {
	const day = (id: string, name = id) => ({ id, name, programId: 'p' });
	const days = [day('push'), day('pull'), day('legs')];

	it('offer Rename, the moves that exist, and Delete', () => {
		const actions = (id: string, of = program({}), list = days) =>
			workoutDayMenu(of, list, id).map(({ action, disabled }) =>
				disabled ? `${action} (disabled)` : action
			);
		expect(actions('pull')).toEqual(['rename', 'move left', 'move right', 'delete']);
		expect(actions('push')).toEqual(['rename', 'move right', 'delete']);
		expect(actions('legs')).toEqual(['rename', 'move left', 'delete']);
		expect(actions('push', program({}), [day('push')])).toEqual(['rename', 'delete (disabled)']);
		expect(actions('push', program({}), [day('push'), day('pull')])).toEqual([
			'rename',
			'move right',
			'delete'
		]);
		expect(actions('pull', program({ cycleRunning: true }))).toEqual(['rename']);
		expect(actions('pull', program({ archived: true }))).toEqual([]);
	});

	it('move right, and refuse a move past either end', async () => {
		const { programs, idOf, shown } = await rotation(['Push', 'Pull', 'Legs']);
		expect(await programs.moveWorkoutDay(await idOf('Push'), 'right')).toEqual({ ok: true });
		expect(await shown()).toEqual(['Pull', 'Push', 'Legs']);
		expect(await programs.moveWorkoutDay(await idOf('Push'), 'right')).toEqual({ ok: true });
		expect(await shown()).toEqual(['Pull', 'Legs', 'Push']);
		expect(await programs.moveWorkoutDay(await idOf('Push'), 'right')).toEqual({
			ok: false,
			problem: "This Workout Day can't move further right."
		});
		expect(await programs.moveWorkoutDay(await idOf('Pull'), 'left')).toEqual({
			ok: false,
			problem: "This Workout Day can't move further left."
		});
		expect(await shown()).toEqual(['Pull', 'Legs', 'Push']);
	});

	it('move past Workout Days that share a sort key from another Device', async () => {
		const tied = await rotation(['Push', 'Pull', 'Legs', 'Arms'], 'x');
		expect(await tied.shown()).toEqual(['Push', 'Pull', 'Legs', 'Arms']);
		await tied.programs.moveWorkoutDay(await tied.idOf('Legs'), 'left');
		expect(await tied.shown()).toEqual(['Push', 'Legs', 'Pull', 'Arms']);
		await tied.programs.moveWorkoutDay(await tied.idOf('Pull'), 'right');
		expect(await tied.shown()).toEqual(['Push', 'Legs', 'Arms', 'Pull']);
	});

	it('move one place among Workout Days that share a sort key', async () => {
		const names = ['Push', 'Pull', 'Legs', 'Arms', 'Abs'];
		for (const [at, name] of names.entries())
			for (const way of ['left', 'right'] as const) {
				const to = way === 'left' ? at - 1 : at + 1;
				if (to < 0 || to >= names.length) continue;
				const tied = await rotation(names, 'x');
				await tied.programs.moveWorkoutDay(await tied.idOf(name), way);
				const expected = names.toSpliced(at, 1).toSpliced(to, 0, name);
				expect(await tied.shown(), `${name} ${way}`).toEqual(expected);
			}
	});

	it('give new sort keys only to the tied rows on the shorter side of a move', async () => {
		const tied = await rotation(['Push', 'Pull', 'Legs', 'Arms', 'Abs'], 'x');
		const rekeyed = async (name: string) => {
			const before = await tied.store.read(WORKOUT_DAY.name);
			await tied.programs.moveWorkoutDay(await tied.idOf(name), 'left');
			const after = await tied.store.read(WORKOUT_DAY.name);
			return after
				.filter((day) => before.find(({ id }) => id === day.id)!.sortKey !== day.sortKey)
				.map((day) => day.name)
				.sort();
		};
		expect(await rekeyed('Abs')).toEqual(['Abs', 'Arms']);
		expect(await rekeyed('Legs')).toEqual(['Legs']);
	});

	it('bring a deleted Workout Day back in its place on Undo', async () => {
		const { programs, id, idOf, shown } = await rotation(['Push', 'Pull', 'Legs']);
		const pull = { id: await idOf('Pull'), name: 'Pull', programId: id };
		expect(await programs.removeWorkoutDay(pull.id)).toEqual({ ok: true });
		expect(await shown()).toEqual(['Push', 'Legs']);
		expect(await programs.undoRemoveWorkoutDay(pull)).toEqual({ ok: true });
		expect(await shown()).toEqual(['Push', 'Pull', 'Legs']);
	});

	it('save a new name with its extra spaces removed', async () => {
		const { programs, idOf, shown } = await rotation(['Push']);
		expect(await programs.renameWorkoutDay(await idOf('Push'), '  Push   A ')).toEqual({
			ok: true
		});
		expect(await shown()).toEqual(['Push A']);
	});

	it('refuse every change in an Archived Program, naming it', async () => {
		const { programs, logged, id, idOf } = await rotation(['Push', 'Pull']);
		const push = await idOf('Push');
		logged.add(id);
		await programs.archive(id);
		const problem = {
			ok: false,
			problem: 'Push Pull Legs is archived. Restore it to make changes.'
		};
		expect(await programs.addWorkoutDay(id, 'Legs')).toEqual(problem);
		expect(await programs.renameWorkoutDay(push, 'Push A')).toEqual(problem);
		expect(await programs.moveWorkoutDay(push, 'right')).toEqual(problem);
		expect(await programs.removeWorkoutDay(push)).toEqual(problem);
	});

	it('refuse a change to a Workout Day or Program that is not on this Device', async () => {
		const { programs } = await open();
		const away = '0193b3a0-0000-7000-8000-00000000000f';
		expect(await programs.addWorkoutDay(away, 'Legs')).toEqual({
			ok: false,
			problem: 'This Program is not on this Device.'
		});
		const notHere = { ok: false, problem: 'This Workout Day is not on this Device.' };
		expect(await programs.renameWorkoutDay(away, 'Legs')).toEqual(notHere);
		expect(await programs.moveWorkoutDay(away, 'left')).toEqual(notHere);
		expect(await programs.removeWorkoutDay(away)).toEqual(notHere);
	});

	it('change a name while a Cycle runs, but not the Rotation or per week', async () => {
		const { programs, cycles, id, idOf, shown } = await rotation(['Push', 'Pull']);
		cycles.add(id);
		expect(await programs.renameWorkoutDay(await idOf('Push'), 'Push A')).toEqual({ ok: true });
		expect(await programs.edit(id, { name: 'PPL', perWeek: 4 })).toEqual({ ok: true });
		expect(await programs.edit(id, { name: 'PPL', perWeek: 5 })).toEqual({
			ok: false,
			problem: 'End the running Cycle to change Workout Days or per week.'
		});
		expect(await shown()).toEqual(['Push A', 'Pull']);
	});

	it('refuse an Undo of a delete in an Archived Program, while a Cycle runs, or for a Program not on this Device', async () => {
		const { programs, logged, cycles, id, idOf } = await rotation(['Push', 'Pull', 'Legs']);
		const [pull, legs] = [
			{ id: await idOf('Pull'), name: 'Pull', programId: id },
			{ id: await idOf('Legs'), name: 'Legs', programId: id }
		];
		await programs.removeWorkoutDay(pull.id);
		await programs.removeWorkoutDay(legs.id);
		cycles.add(id);
		expect(await programs.undoRemoveWorkoutDay(pull)).toEqual({
			ok: false,
			problem: 'End the running Cycle to change Workout Days or per week.'
		});
		cycles.delete(id);
		logged.add(id);
		await programs.archive(id);
		expect(await programs.undoRemoveWorkoutDay(legs)).toEqual({
			ok: false,
			problem: 'Push Pull Legs is archived. Restore it to make changes.'
		});
		const away = '0193b3a0-0000-7000-8000-00000000000e';
		expect(
			await programs.undoRemoveWorkoutDay({ id: legs.id, name: 'Legs', programId: away })
		).toEqual({
			ok: false,
			problem: 'This Workout Day is not on this Device.'
		});
	});

	it('can be added only when the Program is not Archived and no Cycle runs', () => {
		expect(canAddWorkoutDay(program({}))).toBe(true);
		expect(canAddWorkoutDay(program({ archived: true }))).toBe(false);
		expect(canAddWorkoutDay(program({ cycleRunning: true }))).toBe(false);
	});

	it('get the next free number as their default name', () => {
		expect(nextWorkoutDayName([])).toBe('Day 1');
		expect(nextWorkoutDayName(days)).toBe('Day 4');
	});
});

describe('the Prescriptions of a Workout Day', () => {
	const prescription = (fields: { sets: number; from: number; to: number; timed: boolean }) => ({
		id: 'p',
		workoutDayId: 'd',
		exerciseId: 'e',
		exercise: 'Plank',
		supersetId: '',
		label: 'A',
		...fields
	});

	async function pushDay() {
		const { programs, store, logged, id, idOf } = await rotation(['Push', 'Pull']);
		return {
			programs,
			store,
			logged,
			id,
			push: { id: await idOf('Push'), name: 'Push', programId: id }
		};
	}

	it('read as Sets × range, with one number for a fixed target and "s" for seconds', () => {
		expect(planOf(prescription({ sets: 3, from: 8, to: 12, timed: false }))).toBe('3 × 8–12');
		expect(planOf(prescription({ sets: 5, from: 5, to: 5, timed: false }))).toBe('5 × 5');
		expect(planOf(prescription({ sets: 3, from: 30, to: 45, timed: true }))).toBe('3 × 30–45 s');
	});

	it('add an Exercise ticked twice only once', async () => {
		const { programs, push } = await pushDay();
		const bench = catalogueId('Barbell Bench Press');
		expect(await programs.addPrescriptions(push, [bench, bench])).toEqual({ ok: true });
		expect((await programs.prescriptions(push.id)).map((shown) => shown.exercise)).toEqual([
			'Barbell Bench Press'
		]);
	});

	it('refuse an Exercise that is not on this Device, and add none of the others', async () => {
		const { programs, push } = await pushDay();
		expect(
			await programs.addPrescriptions(push, [
				catalogueId('Plank'),
				'0193b3a0-0000-7000-8000-00000000000d'
			])
		).toEqual({ ok: false, problem: 'This Exercise is not on this Device.' });
		expect(await programs.prescriptions(push.id)).toEqual([]);
	});

	it('refuse an Archived Exercise, naming it, and add none of the others', async () => {
		const { programs, store, push } = await pushDay();
		await store.write(EXERCISE.name, catalogueId('Pull-Up'), { archived: true });
		expect(
			await programs.addPrescriptions(push, [catalogueId('Plank'), catalogueId('Pull-Up')])
		).toEqual({ ok: false, problem: 'Pull-Up is archived. Restore it to add it.' });
		expect(await programs.prescriptions(push.id)).toEqual([]);
	});

	it('refuse an add in an Archived Program, naming it', async () => {
		const { programs, logged, id, push } = await pushDay();
		logged.add(id);
		await programs.archive(id);
		expect(await programs.addPrescriptions(push, [catalogueId('Plank')])).toEqual({
			ok: false,
			problem: 'Push Pull Legs is archived. Restore it to make changes.'
		});
	});

	it('refuse to delete a Prescription in an Archived Program, naming it', async () => {
		const { programs, logged, id, push } = await pushDay();
		await programs.addPrescriptions(push, [catalogueId('Plank')]);
		const [plank] = await programs.prescriptions(push.id);
		logged.add(id);
		await programs.archive(id);
		expect(await programs.removePrescription(plank.id)).toEqual({
			ok: false,
			problem: 'Push Pull Legs is archived. Restore it to make changes.'
		});
		expect(await programs.prescriptions(push.id)).toHaveLength(1);
	});

	it('refuse an Undo of a delete when the Workout Day holds that Exercise again', async () => {
		const { programs, push } = await pushDay();
		await programs.addPrescriptions(push, [catalogueId('Plank')]);
		const [plank] = await programs.prescriptions(push.id);
		await programs.removePrescription(plank.id);
		await programs.addPrescriptions(push, [catalogueId('Plank')]);
		expect(await programs.undoRemovePrescription(plank)).toEqual({
			ok: false,
			problem: 'Plank is already in Push.'
		});
		expect((await programs.prescriptions(push.id)).map((shown) => shown.exercise)).toEqual([
			'Plank'
		]);
	});

	it('bring a deleted Prescription back on a second Undo too', async () => {
		const { programs, push } = await pushDay();
		await programs.addPrescriptions(push, [catalogueId('Plank')]);
		const [plank] = await programs.prescriptions(push.id);
		await programs.removePrescription(plank.id);
		expect(await programs.undoRemovePrescription(plank)).toEqual({ ok: true });
		expect(await programs.undoRemovePrescription(plank)).toEqual({ ok: true });
		expect((await programs.prescriptions(push.id)).map((shown) => shown.id)).toEqual([plank.id]);
	});

	it('refuse a move in an Archived Program, naming it, even past the end', async () => {
		const { programs, logged, id, push } = await pushDay();
		await programs.addPrescriptions(push, [catalogueId('Plank'), catalogueId('Squat')]);
		const [plank] = await programs.prescriptions(push.id);
		logged.add(id);
		await programs.archive(id);
		expect(await programs.movePrescription(plank.id, 'up')).toEqual({
			ok: false,
			problem: 'Push Pull Legs is archived. Restore it to make changes.'
		});
	});

	it('refuse to delete a Prescription that is not on this Device', async () => {
		const { programs } = await pushDay();
		expect(await programs.removePrescription('0193b3a0-0000-7000-8000-00000000000c')).toEqual({
			ok: false,
			problem: 'This Prescription is not on this Device.'
		});
	});

	it('keep the live list up to date, in the order they were added', async () => {
		const { programs, push } = await pushDay();
		const seen: string[][] = [];
		const stop = programs
			.livePrescriptions(push.id)
			.subscribe((list) => list && seen.push(list.map((shown) => shown.label + shown.exercise)));
		await programs.addPrescriptions(push, [catalogueId('Plank')]);
		await programs.addPrescriptions(push, [catalogueId('Push-Up'), catalogueId('Cable Fly')]);
		await vi.waitFor(() => expect(seen.at(-1)).toEqual(['APlank', 'BPush-Up', 'CCable Fly']));
		stop();
	});

	it('offer Move up except on the first row, and Move down except on the last', () => {
		const held = ['a', 'b', 'c'].map((id) => ({
			...prescription({ sets: 3, from: 8, to: 12, timed: false }),
			id
		}));
		expect(prescriptionMenu(held, 'a')).toEqual(['move down', 'delete']);
		expect(prescriptionMenu(held, 'b')).toEqual(['move up', 'move down', 'delete']);
		expect(prescriptionMenu(held, 'c')).toEqual(['move up', 'delete']);
		expect(prescriptionMenu(held, 'gone')).toEqual(['delete']);
	});

	it('add new Exercises after the rows the Workout Day holds', async () => {
		const { programs, push } = await pushDay();
		await programs.addPrescriptions(push, [catalogueId('Plank'), catalogueId('Squat')]);
		await programs.addPrescriptions(push, [catalogueId('Push-Up')]);
		await programs.addPrescriptions(push, [catalogueId('Cable Fly'), catalogueId('Pull-Up')]);
		expect((await programs.prescriptions(push.id)).map((shown) => shown.exercise)).toEqual([
			'Plank',
			'Squat',
			'Push-Up',
			'Cable Fly',
			'Pull-Up'
		]);
	});

	it('move a row up and down, and refuse a move past either end, naming the way', async () => {
		const { programs, push } = await pushDay();
		await programs.addPrescriptions(push, ['Plank', 'Squat', 'Push-Up'].map(catalogueId));
		const shown = async () =>
			(await programs.prescriptions(push.id)).map((prescription) => prescription.exercise);
		const [plank, squat, pushUp] = await programs.prescriptions(push.id);
		expect(await programs.movePrescription(plank.id, 'up')).toEqual({
			ok: false,
			problem: "This Exercise can't move further up."
		});
		expect(await programs.movePrescription(pushUp.id, 'down')).toEqual({
			ok: false,
			problem: "This Exercise can't move further down."
		});
		expect(await programs.movePrescription(squat.id, 'up')).toEqual({ ok: true });
		expect(await shown()).toEqual(['Squat', 'Plank', 'Push-Up']);
		expect(await programs.movePrescription(squat.id, 'down')).toEqual({ ok: true });
		expect(await shown()).toEqual(['Plank', 'Squat', 'Push-Up']);
	});

	it('refuse a drop of a row deleted on another Device during the drag', async () => {
		const { programs, push } = await pushDay();
		await programs.addPrescriptions(push, ['Plank', 'Squat'].map(catalogueId));
		const held = await programs.prescriptions(push.id);
		const drag = programs.dragPrescription(held, held[1].id);
		drag.moveTo(0);
		await programs.removePrescription(held[1].id);
		expect(await drag.drop()).toEqual({
			ok: false,
			problem: 'This Prescription is not on this Device.'
		});
	});

	it('refuse a drop above a row deleted on another Device during the drag', async () => {
		const { programs, push } = await pushDay();
		await programs.addPrescriptions(push, ['Plank', 'Squat'].map(catalogueId));
		const held = await programs.prescriptions(push.id);
		const drag = programs.dragPrescription(held, held[1].id);
		drag.moveTo(0);
		await programs.removePrescription(held[0].id);
		expect(await drag.drop()).toEqual({
			ok: false,
			problem: 'This Prescription is not on this Device.'
		});
		expect((await programs.prescriptions(push.id)).map((shown) => shown.exercise)).toEqual([
			'Squat'
		]);
	});

	it('refuse an Undo of a delete after its Workout Day was deleted', async () => {
		const { programs, push } = await pushDay();
		await programs.addPrescriptions(push, [catalogueId('Plank')]);
		const [plank] = await programs.prescriptions(push.id);
		await programs.removePrescription(plank.id);
		await programs.removeWorkoutDay(push.id);
		expect(await programs.undoRemovePrescription(plank)).toEqual({
			ok: false,
			problem: 'This Workout Day is not on this Device.'
		});
	});

	it('refuse an edit of a Prescription that is not on this Device', async () => {
		const { programs } = await pushDay();
		expect(
			await programs.editPrescription('0193b3a0-0000-7000-8000-00000000000c', {
				sets: 3,
				from: 8,
				to: 12
			})
		).toEqual({ ok: false, problem: 'This Prescription is not on this Device.' });
	});

	it('show a row with an old note without it, and keep the stored note through an edit', async () => {
		const { programs, store, push } = await pushDay();
		await programs.addPrescriptions(push, [catalogueId('Plank')]);
		const [plank] = await programs.prescriptions(push.id);
		await store.write(PRESCRIPTION.name, plank.id, { note: 'Brace' });

		const [shown] = await programs.prescriptions(push.id);
		expect(planOf(shown)).toBe('3 × 30–45 s');
		expect(shown).not.toHaveProperty('note');

		expect(await programs.editPrescription(plank.id, { sets: 4, from: 30, to: 45 })).toEqual({
			ok: true
		});
		expect(await store.read(PRESCRIPTION.name)).toMatchObject([{ sets: 4, note: 'Brace' }]);
	});

	it('say the Workout Day was deleted elsewhere when an add finds it gone', async () => {
		const { programs, push } = await pushDay();
		await programs.removeWorkoutDay(push.id);
		expect(await programs.addPrescriptions(push, [catalogueId('Plank')])).toEqual({
			ok: false,
			problem: 'Push was deleted on another Device. Nothing was added.',
			deletedElsewhere: true
		});
	});

	it('show a row whose Exercise is not on this Device with no name, and 0 for a missing number', async () => {
		const { programs, store, push } = await pushDay();
		await store.write(PRESCRIPTION.name, '0193b3a0-0000-7000-8000-0000000000d1', {
			workoutDayId: push.id,
			exerciseId: '0193b3a0-0000-7000-8000-0000000000e1',
			sets: 3,
			from: 'eight',
			to: 12,
			sortKey: 'a0',
			supersetId: ''
		});
		expect(await programs.prescriptions(push.id)).toMatchObject([
			{ exercise: '', exerciseArchived: false, timed: false, sets: 3, from: 0, to: 12 }
		]);
	});

	it('drop a row between two rows with the same sort key above the row it lands on', async () => {
		const { programs, store, push } = await pushDay();
		const names = ['Plank', 'Squat', 'Push-Up'];
		for (const [at, name] of names.entries())
			await store.write(PRESCRIPTION.name, `0193b3a0-0000-7000-8000-0000000000a${at}`, {
				workoutDayId: push.id,
				exerciseId: catalogueId(name),
				sets: 3,
				from: 8,
				to: 12,
				sortKey: 'V',
				supersetId: ''
			});
		const held = await programs.prescriptions(push.id);
		const drag = programs.dragPrescription(held, held[2].id);
		drag.moveTo(1);
		expect(await drag.drop()).toEqual({ ok: true });
		const shown = (await programs.prescriptions(push.id)).map((row) => row.exercise);
		expect(shown.indexOf('Push-Up')).toBeLessThan(shown.indexOf('Squat'));
		expect(shown).toEqual(['Plank', 'Push-Up', 'Squat']);
	});

	it('drop a row exactly where it lands among rows with the same sort key', async () => {
		const names = ['Plank', 'Squat', 'Push-Up', 'Cable Fly'];
		for (const [from, moved] of names.entries())
			for (const to of names.keys()) {
				const { programs, store, push } = await pushDay();
				for (const [at, name] of names.entries())
					await store.write(PRESCRIPTION.name, `0193b3a0-0000-7000-8000-0000000000a${at}`, {
						workoutDayId: push.id,
						exerciseId: catalogueId(name),
						sets: 3,
						from: 8,
						to: 12,
						sortKey: 'V',
						supersetId: ''
					});
				const held = await programs.prescriptions(push.id);
				const drag = programs.dragPrescription(held, held[from].id);
				drag.moveTo(to);
				await drag.drop();
				const expected = names.toSpliced(from, 1).toSpliced(to, 0, moved);
				const shown = (await programs.prescriptions(push.id)).map((row) => row.exercise);
				expect(shown, `${moved} to place ${to}`).toEqual(expected);
			}
	});

	it('order rows with the same sort key by when each was placed there, then by id', async () => {
		const { programs, store, push } = await pushDay();
		const ids = ['0193b3a0-0000-7000-8000-0000000000f3', '0193b3a0-0000-7000-8000-0000000000f1'];
		for (const [at, id] of ids.entries())
			await store.write(PRESCRIPTION.name, id, {
				workoutDayId: push.id,
				exerciseId: catalogueId(['Plank', 'Squat'][at]),
				sets: 3,
				from: 8,
				to: 12,
				sortKey: 'a0',
				supersetId: ''
			});
		expect((await programs.prescriptions(push.id)).map((shown) => shown.exercise)).toEqual([
			'Plank',
			'Squat'
		]);
	});
});

describe('the Supersets of a Workout Day', () => {
	const NAMES = ['Barbell Bench Press', 'Cable Fly', 'Push-Up', 'Plank'];

	async function pushDay(count = NAMES.length) {
		const opened = await rotation(['Push', 'Pull']);
		const push = { id: await opened.idOf('Push'), name: 'Push', programId: opened.id };
		await opened.programs.addPrescriptions(push, NAMES.slice(0, count).map(catalogueId));
		const held = async () => opened.programs.prescriptions(push.id);
		const ids = (await held()).map((shown) => shown.id);
		const shown = async () =>
			(await held()).map((row) => ({ label: row.label, supersetId: row.supersetId }));
		const labels = async () => (await held()).map((row) => row.label);
		return { ...opened, push, ids, held, shown, labels };
	}

	it('split a Superset of four in the middle into two Supersets', async () => {
		const { programs, ids, labels } = await pushDay();
		await programs.joinSuperset(ids[0], ids[1]);
		await programs.joinSuperset(ids[1], ids[2]);
		await programs.joinSuperset(ids[2], ids[3]);
		expect(await labels()).toEqual(['A1', 'A2', 'A3', 'A4']);
		expect(await programs.splitSuperset(ids[1], ids[2])).toEqual({ ok: true });
		expect(await labels()).toEqual(['A1', 'A2', 'B1', 'B2']);
	});

	it('give each part of one row an empty Superset id on a split', async () => {
		const { programs, ids, shown } = await pushDay(2);
		await programs.joinSuperset(ids[0], ids[1]);
		await programs.splitSuperset(ids[0], ids[1]);
		expect(await shown()).toEqual([
			{ label: 'A', supersetId: '' },
			{ label: 'B', supersetId: '' }
		]);
	});

	it('keep the Superset id on a join of two rows already in one Superset', async () => {
		const { programs, ids, shown } = await pushDay(2);
		expect(await programs.splitSuperset(ids[0], ids[1])).toEqual({ ok: true });
		await programs.joinSuperset(ids[0], ids[1]);
		const joined = await shown();
		expect(await programs.joinSuperset(ids[0], ids[1])).toEqual({ ok: true });
		expect(await shown()).toEqual(joined);
	});

	it('write nothing for rows that are no longer next to each other', async () => {
		const { programs, ids, labels } = await pushDay(3);
		expect(await programs.joinSuperset(ids[0], ids[2])).toEqual({ ok: true });
		expect(await labels()).toEqual(['A', 'B', 'C']);
	});

	it('keep a row dropped at the edge of its own Superset in it', async () => {
		const { programs, ids, held, labels } = await pushDay(3);
		await programs.joinSuperset(ids[1], ids[2]);
		const drag = programs.dragPrescription(await held(), ids[2]);
		drag.moveTo(1);
		expect(await drag.drop()).toEqual({ ok: true });
		expect(await labels()).toEqual(['A', 'B1', 'B2']);
	});

	it('keep a dropped row apart from an apart row that has its old Superset id', async () => {
		const { programs, store, ids, held, labels } = await pushDay(3);
		const old = '0193b3a0-0000-7000-8000-0000000000bb';
		await store.write(PRESCRIPTION.name, ids[0], { supersetId: old });
		await store.write(PRESCRIPTION.name, ids[2], { supersetId: old });
		expect(await labels()).toEqual(['A', 'B', 'C']);
		const drag = programs.dragPrescription(await held(), ids[2]);
		drag.moveTo(1);
		expect(await drag.drop()).toEqual({ ok: true });
		expect(await labels()).toEqual(['A', 'B', 'C']);
	});

	it('label the rows after Z as AA, AB and on', async () => {
		const { programs, store, id } = await open().then(async (opened) => ({
			...opened,
			id: await opened.create('Push Pull Legs')
		}));
		const [day] = await programs.workoutDays(id);
		for (let at = 0; at < 28; at += 1)
			await store.write(
				PRESCRIPTION.name,
				`0193b3a0-0000-7000-8000-0000000001${String(at).padStart(2, '0')}`,
				{
					workoutDayId: day.id,
					exerciseId: catalogueId('Plank'),
					sortKey: `a${String(at).padStart(2, '0')}`,
					supersetId: ''
				}
			);
		const labels = (await programs.prescriptions(day.id)).map((row) => row.label);
		expect(labels.slice(24)).toEqual(['Y', 'Z', 'AA', 'AB']);
	});

	it('join and split while a Cycle runs, but not in an Archived Program', async () => {
		const { programs, ids, labels, id, cycles, logged } = await pushDay(2);
		cycles.add(id);
		expect(await programs.joinSuperset(ids[0], ids[1])).toEqual({ ok: true });
		expect(await labels()).toEqual(['A1', 'A2']);
		logged.add(id);
		await programs.archive(id);
		const archived = {
			ok: false,
			problem: 'Push Pull Legs is archived. Restore it to make changes.'
		};
		expect(await programs.splitSuperset(ids[0], ids[1])).toEqual(archived);
		expect(await programs.joinSuperset(ids[0], ids[1])).toEqual(archived);
		expect(await labels()).toEqual(['A1', 'A2']);
	});

	it('split nothing when the rows named are not next to each other', async () => {
		const { programs, ids, labels } = await pushDay(3);
		await programs.joinSuperset(ids[0], ids[1]);
		expect(await programs.splitSuperset(ids[0], ids[2])).toEqual({ ok: true });
		expect(await labels()).toEqual(['A1', 'A2', 'B']);
	});

	it('refuse a join or split of a Prescription that is not on this Device', async () => {
		const { programs, ids } = await pushDay(1);
		const missing = '0193b3a0-0000-7000-8000-00000000000c';
		const notHere = { ok: false, problem: 'This Prescription is not on this Device.' };
		expect(await programs.joinSuperset(ids[0], missing)).toEqual(notHere);
		expect(await programs.splitSuperset(missing, ids[0])).toEqual(notHere);
	});
});

describe('a duplicate of a Program', () => {
	async function withSupersets() {
		const opened = await open();
		const id = await opened.create('Push Pull Legs');
		const [push] = await opened.programs.workoutDays(id);
		const names = ['Barbell Bench Press', 'Cable Fly', 'Dumbbell Fly', 'Push-Up'];
		await opened.programs.addPrescriptions(push, names.map(catalogueId));
		const ids = (await opened.programs.prescriptions(push.id)).map((row) => row.id);
		await opened.programs.joinSuperset(ids[0], ids[1]);
		await opened.programs.joinSuperset(ids[2], ids[3]);
		const copied = await opened.programs.duplicate(id);
		if (!copied.ok) throw new Error(copied.problem);
		const [copyDay] = await opened.programs.workoutDays(copied.id);
		return { ...opened, id, push, copy: copied.id, copyDay };
	}

	it('leaves an old note on the original, and writes none on the copy', async () => {
		const { programs, store, id, idOf } = await rotation(['Push']);
		const push = { id: await idOf('Push'), name: 'Push', programId: id };
		await programs.addPrescriptions(push, [catalogueId('Plank')]);
		const [plank] = await programs.prescriptions(push.id);
		await store.write(PRESCRIPTION.name, plank.id, { note: 'Brace' });

		await programs.duplicate(id);

		const records = await store.read(PRESCRIPTION.name);
		expect(records).toHaveLength(2);
		expect(records.find((record) => record.id === plank.id)).toHaveProperty('note', 'Brace');
		expect(records.find((record) => record.id !== plank.id)).not.toHaveProperty('note');
	});

	it('gives the copy new ids for its Workout Days, Prescriptions and Supersets', async () => {
		const { programs, push, copyDay } = await withSupersets();
		const [before, after] = await Promise.all([
			programs.prescriptions(push.id),
			programs.prescriptions(copyDay.id)
		]);
		expect(copyDay.id).not.toBe(push.id);
		const ids = (rows: typeof before, field: 'id' | 'supersetId') =>
			new Set(rows.map((row) => row[field]));
		expect([...ids(after, 'id')].filter((id) => ids(before, 'id').has(id))).toEqual([]);
		expect(ids(after, 'supersetId').size).toBe(2);
		expect([...ids(after, 'supersetId')].filter((id) => ids(before, 'supersetId').has(id))).toEqual(
			[]
		);
		expect(after.map((row) => row.label)).toEqual(['A1', 'A2', 'B1', 'B2']);
	});

	it('keeps the copy apart when the original joins or splits later', async () => {
		const { programs, push, copyDay } = await withSupersets();
		const [first, second] = await programs.prescriptions(push.id);
		expect(await programs.splitSuperset(first.id, second.id)).toEqual({ ok: true });
		const labels = async (dayId: string) =>
			(await programs.prescriptions(dayId)).map((row) => row.label);
		expect(await labels(push.id)).toEqual(['A', 'B', 'C1', 'C2']);
		expect(await labels(copyDay.id)).toEqual(['A1', 'A2', 'B1', 'B2']);
	});

	it('names the copy from the stored name, not the numbered name it shows', async () => {
		const { programs, store, create } = await open();
		await create('Push');
		const other = '0193b3a0-0000-7000-8000-0000000000aa';
		await store.write(PROGRAM.name, other, { name: 'Push', perWeek: 3, sortKey: 'b' });
		expect((await programs.find(other))?.name).toBe('Push (2)');
		const copied = await programs.duplicate(other);
		if (!copied.ok) throw new Error(copied.problem);
		expect(copied.name).toBe('Push (copy)');
		expect((await programs.find(copied.id))?.name).toBe('Push (copy)');
	});

	it('names the copy by the next free number, ignoring letter case and extra spaces', async () => {
		const { programs, create } = await open();
		const id = await create('Push Pull Legs');
		await create('push pull legs (COPY)');
		await create('Push  Pull Legs (copy 2)');
		const copied = await programs.duplicate(id);
		if (!copied.ok) throw new Error(copied.problem);
		expect((await programs.find(copied.id))?.name).toBe('Push Pull Legs (copy 3)');
	});

	it('leaves out a deleted Workout Day, and keeps per week', async () => {
		const { programs, create } = await open();
		const id = await create('Push Pull Legs', 5);
		const added = await programs.addWorkoutDay(id, 'Legs');
		if (!added.ok) throw new Error(added.problem);
		await programs.removeWorkoutDay(added.id);
		const copied = await programs.duplicate(id);
		if (!copied.ok) throw new Error(copied.problem);
		expect(names(await programs.workoutDays(copied.id))).toEqual(['Day 1']);
		expect(await programs.find(copied.id)).toMatchObject({ perWeek: 5, workoutDays: 1 });
	});

	it('puts the copy of the last Program at the end', async () => {
		const { programs, create } = await open();
		await create('Upper Lower');
		const id = await create('Push Pull Legs');
		await programs.duplicate(id);
		expect((await programs.list()).map((program) => program.name)).toEqual([
			'Upper Lower',
			'Push Pull Legs',
			'Push Pull Legs (copy)'
		]);
	});

	it('copies a Program while a Cycle runs on it, and the copy runs none', async () => {
		const { programs, create, cycles } = await open();
		const id = await create('Push Pull Legs');
		cycles.add(id);
		const copied = await programs.duplicate(id);
		if (!copied.ok) throw new Error(copied.problem);
		expect(await programs.find(copied.id)).toMatchObject({ cycleRunning: false });
	});

	it('refuses a Program that is not on this Device', async () => {
		const { programs } = await open();
		expect(await programs.duplicate('0193b3a0-0000-7000-8000-00000000000d')).toEqual({
			ok: false,
			problem: 'This Program is not on this Device.'
		});
	});
});

describe('a write when the Device storage fails', () => {
	async function failing() {
		const opened = await open();
		const id = await opened.create('Push Pull Legs');
		const [day] = await opened.programs.workoutDays(id);
		await opened.programs.addPrescriptions(day, [catalogueId('Plank')]);
		const [prescription] = await opened.programs.prescriptions(day.id);
		const restore = failStorageAfterRecords(0);
		return { ...opened, id, day, prescription, restore };
	}
	const failed = { ok: false, problem: SAVE_FAILED };

	it('tells that an edit of a Program was not saved', async () => {
		const { programs, id, restore } = await failing();
		try {
			expect(await programs.edit(id, { name: 'Upper Lower', perWeek: 3 })).toEqual(failed);
		} finally {
			restore();
		}
	});

	it('tells that an edit of a Prescription was not saved', async () => {
		const { programs, prescription, restore } = await failing();
		try {
			expect(await programs.editPrescription(prescription.id, { sets: 4, from: 5, to: 8 })).toEqual(
				failed
			);
		} finally {
			restore();
		}
	});

	it('tells that a new Workout Day was not saved', async () => {
		const { programs, id, restore } = await failing();
		try {
			expect(await programs.addWorkoutDay(id, 'Pull')).toEqual(failed);
		} finally {
			restore();
		}
	});

	it('tells that a rename of a Workout Day was not saved', async () => {
		const { programs, day, restore } = await failing();
		try {
			expect(await programs.renameWorkoutDay(day.id, 'Pull')).toEqual(failed);
		} finally {
			restore();
		}
	});
});

describe('the rows of a plan, in Supersets', () => {
	const row = (id: string, supersetId = '') => ({ id, supersetId });

	it('puts linked rows next to each other in one group, and every other row alone', () => {
		const rows = [row('a'), row('b', 's'), row('c', 's'), row('d', 't'), row('e', 't'), row('f')];
		const ids = inSupersets(rows).map((group) => group.map(({ id }) => id).join(''));
		expect(ids).toEqual(['a', 'bc', 'de', 'f']);
	});

	it('keeps rows with one Superset id apart when another row is between them', () => {
		expect(inSupersets([row('a', 's'), row('b'), row('c', 's')])).toHaveLength(3);
	});
});
