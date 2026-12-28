import { Dexie } from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { deviceSafetyRules, recordTypes, schemaVersion } from '#lib/device-records.js';
import { EXERCISE, SAVE_FAILED } from '#lib/exercises/exercises.js';
import { PROGRAM, SHAPE_LOCKED, WORKOUT_DAY, programLibrary } from '#lib/programs/programs.js';
import { catalogueId, TEST_EXERCISES } from '#lib/testing/exercise-catalogue.js';
import { failStorageAfterRecords } from '#lib/testing/failing-storage.js';
import { openStore } from '#lib/sync/store.js';
import { newId } from '#lib/sync/uuid.js';
import { programSources } from './sources.js';
import { startProblems, trainingLog, type Home } from './training.js';

Dexie.dependencies.indexedDB ??= new IDBFactory();
Dexie.dependencies.IDBKeyRange ??= IDBKeyRange;

async function open() {
	const store = await openStore({
		indexedDB: new IDBFactory(),
		IDBKeyRange,
		recordTypes: recordTypes.map((type) =>
			type.name === EXERCISE.name ? { ...type, starting: TEST_EXERCISES } : type
		),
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
	return { store, programs, training, clock, create };
}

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

describe('Home', () => {
	it('shows the Cycle that started last, by its start time', async () => {
		const { training, clock, create } = await open();
		const [push, upper] = [await create('Push Pull Legs'), await create('Upper Lower')];
		clock.time = 5000;
		await training.start({ programId: push, weeks: 10 });
		clock.time = 3000;
		await training.start({ programId: upper, weeks: 8 });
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
