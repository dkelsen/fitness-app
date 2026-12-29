import { Dexie } from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { deviceSafetyRules, schemaVersion } from '#lib/device-records.js';
import { SAVE_FAILED } from '#lib/commands.js';
import { EXERCISE, exerciseLibrary } from '#lib/exercises/exercises.js';
import {
	planOf,
	PROGRAM,
	SHAPE_LOCKED,
	WORKOUT_DAY,
	programLibrary
} from '#lib/programs/programs.js';
import { catalogueId } from '#lib/testing/exercise-catalogue.js';
import { failStorageAfterRecords } from '#lib/testing/failing-storage.js';
import { TEST_RECORD_TYPES } from '#lib/testing/program-world.js';
import { openStore } from '#lib/sync/store.js';
import { newId } from '#lib/sync/uuid.js';
import { CYCLE } from './records.js';
import { exerciseSources, programSources } from './sources.js';
import {
	startProblems,
	trainingLog,
	type CycleDayPage,
	type CycleDayPlace,
	type Home
} from './training.js';

Dexie.dependencies.indexedDB ??= new IDBFactory();
Dexie.dependencies.IDBKeyRange ??= IDBKeyRange;

async function open() {
	const store = await openStore({
		indexedDB: new IDBFactory(),
		IDBKeyRange,
		recordTypes: TEST_RECORD_TYPES,
		schemaVersion,
		safetyRules: deviceSafetyRules(programSources)
	});
	const clock = { time: 1000 };
	const programs = programLibrary(store);
	const training = trainingLog(store, { now: () => clock.time });
	async function create(name: string, exercises = ['Cable Fly'], perWeek = 4) {
		const created = await programs.create({ name, perWeek });
		if (!created.ok) throw new Error(created.problem);
		const [day] = await programs.workoutDays(created.id);
		const added = await programs.addPrescriptions(day, exercises.map(catalogueId));
		if (!added.ok) throw new Error(added.problem);
		return created.id;
	}
	async function running(exercises?: string[], perWeek?: number, weeks = 2) {
		const programId = await create('Push Pull Legs', exercises, perWeek);
		const started = await training.start({ programId, weeks });
		if (!started.ok) throw new Error(started.problem);
		const [workoutDay] = await programs.workoutDays(programId);
		const place = (week: number, day: number): CycleDayPlace => ({
			cycleId: started.id,
			week,
			day
		});
		return { programId, workoutDay, place };
	}
	const states = async () =>
		(await training.home.read()).cycle?.weeks.map((week) => week.map((day) => day.state));
	return { store, programs, training, clock, create, running, states };
}

const planLines = (page: CycleDayPage | null) =>
	page?.exercises.map((row) => `${row.label} ${row.exercise} ${planOf(row)}`);

describe('the Programs that can start a Cycle', () => {
	it('keep the order of the Programs list, with their Workout Days per week', async () => {
		const { training, programs, create } = await open();
		const first = await create('Push Pull Legs');
		await create('Empty', []);
		await create('Upper Lower', ['Cable Fly', 'Barbell Bench Press'], 3);
		await programs.duplicate(first);

		expect((await training.startable.read()).map(({ name, perWeek }) => [name, perWeek])).toEqual([
			['Push Pull Legs', 4],
			['Push Pull Legs (copy)', 4],
			['Upper Lower', 3]
		]);
	});
});

describe('starting a Cycle', () => {
	it('names each field that is missing', () => {
		expect(startProblems({ programId: undefined, weeks: undefined })).toEqual({
			program: 'Pick a Program',
			weeks: 'Enter the number of Cycle Weeks'
		});
		expect(startProblems({ programId: 'p', weeks: 2.5 })).toEqual({
			weeks: 'Enter the number of Cycle Weeks'
		});
		expect(startProblems({ programId: 'p', weeks: -1 })).toEqual({
			weeks: 'Enter the number of Cycle Weeks'
		});
		expect(startProblems({ programId: 'p', weeks: 52 })).toEqual({});
	});

	it('is refused without a Program, with the problem of its field', async () => {
		const { training } = await open();
		expect(await training.start({ programId: undefined, weeks: 10 })).toEqual({
			ok: false,
			problem: 'Pick a Program',
			problems: { program: 'Pick a Program' }
		});
	});

	it('is refused for a Program that can no longer start one', async () => {
		const { training, programs, create } = await open();
		const deleted = await create('Push Pull Legs');
		await programs.remove(deleted);
		const empty = await create('Empty', []);
		for (const programId of [deleted, empty]) {
			expect(await training.start({ programId, weeks: 10 })).toEqual({
				ok: false,
				problem: "This Program can't start a Cycle."
			});
		}
		expect((await training.home.read()).cycle).toBeUndefined();
	});

	it('says so when the Device could not read its Programs', async () => {
		const { store, create } = await open();
		const programId = await create('Push Pull Legs');
		const training = trainingLog(store, { now: () => 1000 });
		store.close();
		expect(await training.start({ programId, weeks: 10 })).toEqual({
			ok: false,
			problem: SAVE_FAILED
		});
	});

	it('says so when the Device could not save it', async () => {
		const { training, create } = await open();
		const programId = await create('Push Pull Legs');
		const restore = failStorageAfterRecords(0);
		try {
			expect(await training.start({ programId, weeks: 10 })).toEqual({
				ok: false,
				problem: SAVE_FAILED
			});
		} finally {
			restore();
		}
		expect((await training.home.read()).cycle).toBeUndefined();
	});
});

describe('starting a Cycle while another one runs', () => {
	it('runs the new one, also when the clock of the Device went back', async () => {
		const { training, clock, create } = await open();
		const [push, upper] = [await create('Push Pull Legs'), await create('Upper Lower')];
		clock.time = 5000;
		await training.start({ programId: push, weeks: 10 });
		clock.time = 3000;
		await training.start({ programId: upper, weeks: 8 });
		expect((await training.home.read()).cycle).toMatchObject({ program: 'Upper Lower' });
		expect(await training.endedEarly.read()).toMatchObject([{ programId: push, week: 1 }]);
	});

	it('leaves the running one as it was when the start is refused', async () => {
		const { training, create, running } = await open();
		const { programId } = await running();
		const empty = await create('Empty', []);
		expect(await training.start({ programId: empty, weeks: 8 })).toMatchObject({ ok: false });
		expect((await training.home.read()).cycle).toMatchObject({ programId });
		expect(await training.endedEarly.read()).toEqual([]);
	});

	it('keeps the Cycle Week in which each earlier one ended', async () => {
		const { training, running } = await open();
		const { programId, place } = await running(undefined, 1, 3);
		await training.skipCycleDay(place(1, 1));
		const { cycleId: first } = place(1, 1);
		const second = await training.start({ programId, weeks: 2 });
		if (!second.ok) throw new Error(second.problem);
		await training.start({ programId, weeks: 2 });
		expect(await training.endedEarly.read()).toEqual([
			{ id: first, programId, week: 2 },
			{ id: second.id, programId, week: 1 }
		]);
	});
});

describe('ending a Cycle', () => {
	it('shows no Cycle, also when an earlier one started and was never ended', async () => {
		const { store, training, create, running } = await open();
		const upper = await create('Upper Lower');
		await store.write('cycle', newId(), {
			programId: upper,
			weeks: 10,
			perWeek: 4,
			startedAt: 500
		});
		const { place } = await running();
		expect(await training.end(place(1, 1).cycleId)).toEqual({ ok: true });
		expect((await training.home.read()).cycle).toBeUndefined();
		expect(await training.endedEarly.read()).toHaveLength(2);
	});

	it('leaves a Cycle that started later running', async () => {
		const { training, running, clock } = await open();
		const { programId, place } = await running();
		clock.time = 2000;
		const later = await training.start({ programId, weeks: 3 });
		if (!later.ok) throw new Error(later.problem);
		expect(await training.end(place(1, 1).cycleId)).toEqual({ ok: true });
		expect((await training.home.read()).cycle).toMatchObject({ id: later.id });
	});

	it('stays ended when its Program is archived and restored', async () => {
		const { store, training, running } = await open();
		const { programId, place } = await running();
		await training.end(place(1, 1).cycleId);
		await store.write(PROGRAM.name, programId, { archived: true });
		await store.write(PROGRAM.name, programId, { archived: false });
		expect((await training.home.read()).cycle).toBeUndefined();
	});

	it('says so when the Device could not save it, and the Cycle still runs', async () => {
		const { training, running } = await open();
		const { programId, place } = await running();
		const restore = failStorageAfterRecords(0);
		try {
			expect(await training.end(place(1, 1).cycleId)).toEqual({
				ok: false,
				problem: SAVE_FAILED
			});
		} finally {
			restore();
		}
		expect((await training.home.read()).cycle).toMatchObject({ programId });
	});

	it('says so when the Device could not read it', async () => {
		const { store, training, running } = await open();
		const { place } = await running();
		store.close();
		expect(await training.end(place(1, 1).cycleId)).toEqual({ ok: false, problem: SAVE_FAILED });
	});
});

describe('Home', () => {
	it('shows the Cycle that started last, by its start time', async () => {
		const { store, training, create } = await open();
		const [push, upper] = [await create('Push Pull Legs'), await create('Upper Lower')];
		const cycle = { weeks: 10, perWeek: 4 };
		await store.write('cycle', newId(), { ...cycle, programId: push, startedAt: 5000 });
		await store.write('cycle', newId(), { ...cycle, programId: upper, startedAt: 3000 });
		expect((await training.home.read()).cycle).toMatchObject({ program: 'Push Pull Legs' });
	});

	it('shows the later id when two Cycles started at the same time', async () => {
		const { store, training, create } = await open();
		const [push, upper] = [await create('Push Pull Legs'), await create('Upper Lower')];
		const cycle = { weeks: 10, perWeek: 4, startedAt: 1000 };
		const id = (last: string) => `0193b3a0-0000-7000-8000-00000000000${last}`;
		await store.write('cycle', id('1'), { ...cycle, programId: push });
		await store.write('cycle', id('2'), { ...cycle, programId: upper });
		expect((await training.home.read()).cycle).toMatchObject({ id: id('2') });
	});

	it('shows no Cycle while its Program is deleted or Archived, also when an earlier one started', async () => {
		const { store, training, clock, create } = await open();
		const [push, upper] = [await create('Push Pull Legs'), await create('Upper Lower')];
		await training.start({ programId: push, weeks: 10 });
		clock.time = 2000;
		await training.start({ programId: upper, weeks: 8 });
		await store.write(PROGRAM.name, upper, { archived: true });
		expect((await training.home.read()).cycle).toBeUndefined();
		await store.write(PROGRAM.name, upper, { archived: false });
		expect((await training.home.read()).cycle).toMatchObject({ program: 'Upper Lower' });
		await store.remove(PROGRAM.name, upper);
		expect((await training.home.read()).cycle).toBeUndefined();
	});

	it('gives each Cycle Day its number and Exercises, and keeps the per week of the start', async () => {
		const { store, training, programs, create } = await open();
		const programId = await create('Upper Lower', ['Cable Fly', 'Barbell Bench Press'], 2);
		await programs.addWorkoutDay(programId, 'Lower');
		await training.start({ programId, weeks: 2 });
		await store.write(PROGRAM.name, programId, { perWeek: 5 });

		expect((await training.home.read()).cycle?.weeks).toEqual([
			[
				{ week: 1, day: 1, name: 'Day 1', exercises: 2, state: 'next' },
				{ week: 1, day: 2, name: 'Lower', exercises: 0, state: 'open' }
			],
			[
				{ week: 2, day: 1, name: 'Day 1', exercises: 2, state: 'open' },
				{ week: 2, day: 2, name: 'Lower', exercises: 0, state: 'open' }
			]
		]);
	});

	it('still shows the Cycle when a sync left its Rotation empty', async () => {
		const { store, training, programs, create } = await open();
		const programId = await create('Push Pull Legs', ['Cable Fly'], 1);
		await training.start({ programId, weeks: 1 });
		const [day] = await programs.workoutDays(programId);
		await store.remove(WORKOUT_DAY.name, day.id);
		expect((await training.home.read()).cycle?.weeks).toEqual([
			[{ week: 1, day: 1, name: '', exercises: 0, state: 'next' }]
		]);
	});

	it('follows a start, and never shows the Cycle without its Program', async () => {
		const { store, training, create } = await open();
		await create('Upper Lower');
		const shown: (Home | undefined)[] = [];
		const stop = training.home.live().subscribe((home) => shown.push(home));
		await expect.poll(() => shown.at(-1)?.startable).toHaveLength(1);
		const programId = newId();
		await store.writeMany([
			{
				recordType: 'cycle',
				id: newId(),
				fields: { programId, weeks: 1, perWeek: 1, startedAt: 1 }
			},
			{
				recordType: PROGRAM.name,
				id: programId,
				fields: { name: 'Push Pull Legs', perWeek: 1, sortKey: 'a5', archived: false }
			},
			{
				recordType: WORKOUT_DAY.name,
				id: newId(),
				fields: { programId, name: 'Push', sortKey: 'a0' }
			}
		]);

		await expect.poll(() => shown.at(-1)?.cycle).toBeDefined();
		stop();
		for (const home of shown) {
			if (home?.cycle)
				expect(home.cycle).toMatchObject({
					program: 'Push Pull Legs',
					weeks: [[{ name: 'Push' }]]
				});
		}
	});
});

describe('opening a Cycle Day', () => {
	it('offers Start and Skip on each open one of the current Cycle Week only', async () => {
		const { training, running } = await open();
		const { place } = await running(['Cable Fly'], 3);
		await training.skipCycleDay(place(1, 2));
		const offers = async (week: number, day: number) => {
			const page = await training.cycleDay(place(week, day)).read();
			return [page?.state, page?.canStart, page?.canSkip];
		};
		expect(await offers(1, 1)).toEqual(['next', true, true]);
		expect(await offers(1, 2)).toEqual(['skipped', false, false]);
		expect(await offers(1, 3)).toEqual(['open', true, true]);
		expect(await offers(2, 1)).toEqual(['open', false, false]);
	});

	it('gives nothing for a place that the running Cycle does not have', async () => {
		const { training, running, clock, create } = await open();
		const { place } = await running(['Cable Fly'], 3);
		for (const missing of [
			place(3, 1),
			place(1, 4),
			place(0, 1),
			place(NaN, NaN),
			{ ...place(1, 1), cycleId: newId() }
		])
			expect(await training.cycleDay(missing).read()).toBeNull();

		clock.time = 2000;
		await training.start({ programId: await create('Upper Lower'), weeks: 1 });
		expect(await training.cycleDay(place(1, 1)).read()).toBeNull();
	});

	it('says "No Exercises yet" only when the Workout Day holds none', async () => {
		const { training, programs, running } = await open();
		const { workoutDay, place } = await running();
		expect((await training.cycleDay(place(1, 1)).read())?.empty).toBeUndefined();
		const [held] = await programs.prescriptions(workoutDay.id);
		await programs.removePrescription(held.id);
		expect((await training.cycleDay(place(1, 1)).read())?.empty).toBe('No Exercises yet');
	});

	it('follows a change of the plan and a skip', async () => {
		const { training, programs, running } = await open();
		const { workoutDay, place } = await running();
		let page: CycleDayPage | null | undefined;
		const stop = training
			.cycleDay(place(1, 1))
			.live()
			.subscribe((shown) => (page = shown));
		await expect.poll(() => planLines(page ?? null)).toEqual(['A Cable Fly 3 × 8–12']);
		const [held] = await programs.prescriptions(workoutDay.id);
		await programs.editPrescription(held.id, { sets: 4, from: 6, to: 8 });
		await expect.poll(() => planLines(page ?? null)).toEqual(['A Cable Fly 4 × 6–8']);
		await training.skipCycleDay(place(1, 1));
		await expect.poll(() => page?.state).toBe('skipped');
		stop();
	});
});

describe('skipping a Cycle Day', () => {
	it('keeps the plan: the order, Sets, range and Supersets', async () => {
		const { training, programs, running } = await open();
		const { workoutDay, place } = await running(['Cable Fly', 'Push-Up', 'Plank'], 2);
		const [fly, pushUp] = await programs.prescriptions(workoutDay.id);
		await programs.joinSuperset(fly.id, pushUp.id);
		await programs.editPrescription(fly.id, { sets: 4, from: 6, to: 8 });
		const plan = ['A1 Cable Fly 4 × 6–8', 'A2 Push-Up 3 × 8–12', 'B Plank 3 × 30–45 s'];
		expect(await training.skipCycleDay(place(1, 1))).toEqual({ ok: true });

		await programs.editPrescription(fly.id, { sets: 2, from: 10, to: 12 });
		await programs.splitSuperset(fly.id, pushUp.id);
		await programs.movePrescription(fly.id, 'down');

		expect(planLines(await training.cycleDay(place(1, 1)).read())).toEqual(plan);
		expect(planLines(await training.cycleDay(place(1, 2)).read())).toEqual([
			'A Push-Up 3 × 8–12',
			'B Cable Fly 2 × 10–12',
			'C Plank 3 × 30–45 s'
		]);
	});

	it('shows on Home with the name and the number of Exercises of the copy', async () => {
		const { training, programs, running } = await open();
		const { workoutDay, place } = await running(['Cable Fly', 'Push-Up'], 1, 2);
		await training.skipCycleDay(place(1, 1));
		await programs.renameWorkoutDay(workoutDay.id, 'Push A');
		await programs.removePrescription((await programs.prescriptions(workoutDay.id))[0].id);

		expect((await training.home.read()).cycle).toMatchObject({
			currentWeek: 2,
			weeks: [
				[{ name: 'Day 1', exercises: 2, state: 'skipped' }],
				[{ name: 'Push A', exercises: 1, state: 'next' }]
			]
		});
	});

	it('opens the next Cycle Week when the whole Cycle Week is skipped, in any order', async () => {
		const { training, running, states } = await open();
		const { place } = await running(['Cable Fly'], 2, 2);
		const week = async () => (await training.home.read()).cycle?.currentWeek;
		await training.skipCycleDay(place(1, 2));
		expect(await states()).toEqual([
			['next', 'skipped'],
			['open', 'open']
		]);
		expect(await week()).toBe(1);
		await training.skipCycleDay(place(1, 1));
		expect(await states()).toEqual([
			['skipped', 'skipped'],
			['next', 'open']
		]);
		expect(await week()).toBe(2);
	});

	it('is refused for one that is skipped, in a later Cycle Week or not there', async () => {
		const { training, running, states } = await open();
		const { place } = await running(['Cable Fly'], 2, 2);
		await training.skipCycleDay(place(1, 1));
		const before = await states();
		for (const refused of [place(1, 1), place(2, 1), place(3, 1)])
			expect(await training.skipCycleDay(refused)).toEqual({
				ok: false,
				problem: "This Cycle Day can't be skipped."
			});
		expect(await states()).toEqual(before);
	});

	it('changes nothing when the Device could not save all of it', async () => {
		const { training, running, states } = await open();
		const { place } = await running(['Cable Fly', 'Push-Up'], 1, 1);
		const restore = failStorageAfterRecords(2);
		try {
			expect(await training.skipCycleDay(place(1, 1))).toEqual({ ok: false, problem: SAVE_FAILED });
		} finally {
			restore();
		}
		expect(await states()).toEqual([['next']]);
	});

	it('says so when the Device could not read it', async () => {
		const { store, training, running } = await open();
		const { place } = await running();
		store.close();
		expect(await training.skipCycleDay(place(1, 1))).toEqual({ ok: false, problem: SAVE_FAILED });
		expect(await training.undoSkip(place(1, 1))).toEqual({ ok: false, problem: SAVE_FAILED });
	});
});

describe('a Cycle Day that two Devices skipped', () => {
	const id = (last: number) => `0193b3a0-0000-7000-8000-00000000000${last}`;

	async function skippedTwice() {
		const opened = await open();
		const { place } = await opened.running(['Cable Fly'], 2, 1);
		const skipRecords = (skipId: string, name: string, exercise: string, copyId: string) => [
			{
				recordType: 'skippedCycleDay',
				id: skipId,
				fields: { ...place(1, 1), workoutDayId: newId(), name }
			},
			{
				recordType: 'prescriptionCopy',
				id: copyId,
				fields: {
					parentId: skipId,
					prescriptionId: newId(),
					exerciseId: catalogueId(exercise),
					sets: 3,
					from: 8,
					to: 12,
					sortKey: 'a0',
					supersetId: ''
				}
			}
		];
		await opened.store.writeMany([
			...skipRecords(id(2), 'Push B', 'Push-Up', id(4)),
			...skipRecords(id(1), 'Push A', 'Dips', id(3))
		]);
		return { ...opened, place };
	}

	it('shows the copy of the first skip only', async () => {
		const { store, training, place } = await skippedTwice();
		const page = await training.cycleDay(place(1, 1)).read();
		expect(page?.name).toBe('Push A');
		expect(planLines(page)).toEqual(['A Dips 3 × 8–12']);
		const offers = async (name: string) => {
			const library = exerciseLibrary(store, exerciseSources(store));
			const found = (await library.list()).find((exercise) => exercise.name === name);
			return found && library.actionFor(found);
		};
		expect(await offers('Dips')).toBe('archive');
		expect(await offers('Push-Up')).toBe('delete');
	});

	it('is open again after one Undo, and other skips stay', async () => {
		const { training, place, states } = await skippedTwice();
		await training.skipCycleDay(place(1, 2));
		expect(await training.undoSkip(place(1, 1))).toEqual({ ok: true });
		expect(await states()).toEqual([['next', 'skipped']]);
	});

	it('stays skipped when the Device could not save the whole Undo', async () => {
		const { training, place, states } = await skippedTwice();
		const restore = failStorageAfterRecords(1);
		try {
			expect(await training.undoSkip(place(1, 1))).toEqual({ ok: false, problem: SAVE_FAILED });
		} finally {
			restore();
		}
		expect(await states()).toEqual([['skipped', 'next']]);
	});
});

describe('the Exercise library, asked by the real sources', () => {
	it('shows a deleted Exercise as Archived while a skipped Cycle Day has it', async () => {
		const { store, training, programs, running } = await open();
		const { workoutDay, place } = await running();
		await training.skipCycleDay(place(1, 1));
		await programs.removePrescription((await programs.prescriptions(workoutDay.id))[0].id);
		await store.remove(EXERCISE.name, catalogueId('Cable Fly'));
		const fly = async () =>
			(await exerciseLibrary(store, exerciseSources(store)).list()).find(
				(exercise) => exercise.name === 'Cable Fly'
			);

		expect(await fly()).toMatchObject({ archived: true });
		expect(planLines(await training.cycleDay(place(1, 1)).read())).toEqual([
			'A Cable Fly 3 × 8–12'
		]);
		await training.undoSkip(place(1, 1));
		expect(await fly()).toBeUndefined();
	});
});

describe('the Program library, asked by the real sources', () => {
	it('locks the shape of the Program whose Cycle runs, and of no other', async () => {
		const { training, programs, create } = await open();
		const [push, upper] = [await create('Push Pull Legs'), await create('Upper Lower')];
		await training.start({ programId: push, weeks: 10 });
		expect(await programs.addWorkoutDay(push, 'Pull')).toEqual({
			ok: false,
			problem: SHAPE_LOCKED
		});
		expect(await programs.addWorkoutDay(upper, 'Lower')).toMatchObject({ ok: true });
	});

	it('shows a start in the live list', async () => {
		const { training, programs, create } = await open();
		const programId = await create('Push Pull Legs');
		let running: boolean | undefined;
		const stop = programs.live().subscribe((all) => (running = all?.[0]?.cycleRunning));
		await expect.poll(() => running).toBe(false);
		await training.start({ programId, weeks: 10 });
		await expect.poll(() => running).toBe(true);
		stop();
	});
});

describe('a skip that arrived in part, because a pull stopped midway', () => {
	async function half() {
		const { store, training, running, states } = await open();
		const { place } = await running(['Cable Fly'], 2, 1);
		const whole = { ...place(1, 1), workoutDayId: newId(), name: 'Push' };
		await store.write('skippedCycleDay', 'half', { ...whole, name: undefined });
		const arrives = () => store.write('skippedCycleDay', 'half', whole);
		return { training, place: place(1, 1), states, arrives };
	}

	it('is not shown without its name', async () => {
		const { training, place, states, arrives } = await half();
		expect(await training.cycleDay(place).read()).toMatchObject({ state: 'next', name: 'Day 1' });
		await arrives();
		expect(await states()).toEqual([['skipped', 'next']]);
	});

	it('goes with an Undo of the skip of that Cycle Day', async () => {
		const { training, place, states, arrives } = await half();
		expect(await training.skipCycleDay(place)).toEqual({ ok: true });
		expect(await training.undoSkip(place)).toEqual({ ok: true });
		await arrives();
		expect(await states()).toEqual([['next', 'open']]);
	});
});

describe('a Cycle that arrived in part, because a pull stopped midway', () => {
	it.each(['weeks', 'perWeek', 'startedAt'] as const)(
		'is not shown without its "%s", and a new Cycle still starts and runs',
		async (missing) => {
			const { store, clock, training, running } = await open();
			const { programId } = await running();
			const [earlier] = await store.read(CYCLE.name);
			await store.write(CYCLE.name, earlier.id, { endedEarlyInWeek: 1 });
			const whole = { programId, weeks: 6, perWeek: 4, startedAt: 2000 };
			const half = Object.fromEntries(Object.entries(whole).filter(([field]) => field !== missing));
			await store.write(CYCLE.name, 'half', half);
			expect((await training.home.read()).cycle).toBeUndefined();

			clock.time = 3000;
			const started = await training.start({ programId, weeks: 3 });
			if (!started.ok) throw new Error(started.problem);
			await store.write(CYCLE.name, 'half', whole);
			const cycles = new Map((await store.read(CYCLE.name)).map((one) => [one.id, one]));
			expect(cycles.get(started.id)?.startedAt).toBe(3000);
			expect(cycles.get('half')?.endedEarlyInWeek).toBeUndefined();
			expect((await training.home.read()).cycle?.id).toBe(started.id);
		}
	);
});
