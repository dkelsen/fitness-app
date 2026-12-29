import { Dexie } from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { SAVE_FAILED } from '#lib/commands.js';
import { EXERCISE } from '#lib/exercises/exercises.js';
import { PROGRAM } from '#lib/programs/programs.js';
import type { RecordType, Shown } from '#lib/sync/store.js';
import { catalogueId } from '#lib/testing/exercise-catalogue.js';
import { failStorageAfterRecords } from '#lib/testing/failing-storage.js';
import {
	NOTHING_SHOWN,
	finish,
	givenDone,
	givenLoggingPage,
	logSet,
	mustFinish,
	type LoggingWorld
} from '#lib/testing/logging-world.js';
import {
	cycleDayPlace,
	endCycle,
	endedEarlyOf,
	givenSkipped,
	openCycleDay,
	prescriptionIn,
	runningCycle,
	skipCycleDay,
	startCycle
} from '#lib/testing/training-world.js';
import { LIFTING_SESSION, PLANNED_EXERCISE, SET, SKIPPED_CYCLE_DAY } from './records.js';

Dexie.dependencies.indexedDB ??= new IDBFactory();
Dexie.dependencies.IDBKeyRange ??= IDBKeyRange;

const HOUR = 3_600_000;

async function pushOpen(exercises = ['Cable Fly', 'Push-Up']) {
	const world = {} as LoggingWorld;
	await givenLoggingPage(world, 'Push', exercises);
	const log = (number: number, exercise = 'Cable Fly', count = '12') =>
		logSet(world, { exercise, number, weight: '20', count });
	const sessions = () => world.store.read(LIFTING_SESSION.name);
	const states = async () => (await runningCycle(world)).weeks[0].map((day) => day.state);
	const boxes = async (day = 1) =>
		(await openCycleDay(world, day)).results?.map((row) => row.boxes.map((box) => box.text));
	return { world, log, sessions, states, boxes };
}

async function copySession(world: LoggingWorld, tag: string, changes: Record<string, unknown>) {
	const [{ id: sessionId, ...session }] = await world.store.read(LIFTING_SESSION.name);
	const [{ id: plannedId, ...planned }] = await world.store.read(PLANNED_EXERCISE.name);
	const [{ id: setId, ...set }] = await world.store.read(SET.name);
	const fields = (type: RecordType, record: Omit<Shown, 'id'>) =>
		Object.fromEntries(type.fields.map((field) => [field, record[field]]));
	await world.store.writeMany([
		{
			recordType: LIFTING_SESSION.name,
			id: tag + sessionId,
			fields: { ...fields(LIFTING_SESSION, session), ...changes }
		},
		{
			recordType: PLANNED_EXERCISE.name,
			id: tag + plannedId,
			fields: { ...fields(PLANNED_EXERCISE, planned), parentId: tag + sessionId }
		},
		{
			recordType: SET.name,
			id: tag + setId,
			fields: { ...fields(SET, set), plannedExerciseId: tag + plannedId, count: 7 }
		}
	]);
}

describe('finishing', () => {
	it('saves the time of the tap', async () => {
		const { world, log, sessions } = await pushOpen();
		await log(1);
		world.time += HOUR;
		expect(await finish(world)).toEqual({ ok: true });
		expect(await sessions()).toMatchObject([{ finishedAt: world.time }]);
	});

	it('saves a time after the last Set, also when the clock of the Device went back', async () => {
		const { world, log, sessions } = await pushOpen();
		await log(1);
		world.time += HOUR;
		await log(2);
		const lastSet = world.time;
		world.time -= 2 * HOUR;
		await mustFinish(world);
		expect((await sessions())[0].finishedAt).toBeGreaterThan(lastSet);
	});

	it('ignores a Set whose time has not arrived yet', async () => {
		const { world, log, sessions } = await pushOpen();
		await log(1);
		const [{ plannedExerciseId }] = await world.store.read(SET.name);
		await world.store.write(SET.name, 'half', { plannedExerciseId, number: 2 });
		world.time += HOUR;
		await mustFinish(world);
		expect((await sessions())[0].finishedAt).toBe(world.time);
	});

	it('is refused with nothing logged, for another Cycle Day, and a second time', async () => {
		const { world, log, sessions } = await pushOpen();
		const refusal = { ok: false, problem: 'There is no Lifting Session to finish here.' };
		expect(await finish(world)).toEqual(refusal);
		await log(1);
		expect(await world.training.finish(await cycleDayPlace(world, 4), undefined)).toEqual(refusal);
		await mustFinish(world);
		const [before] = await sessions();
		world.time += HOUR;
		expect(await finish(world)).toEqual(refusal);
		expect(await sessions()).toEqual([before]);
	});

	it('leaves the Lifting Session in progress when the Device could not save it', async () => {
		const { world, log, states } = await pushOpen();
		await log(1);
		const restore = failStorageAfterRecords(0);
		try {
			expect(await finish(world)).toEqual({ ok: false, problem: SAVE_FAILED });
		} finally {
			restore();
		}
		expect((await runningCycle(world)).inProgress?.name).toBe('Push');
		expect(await finish(world)).toEqual({ ok: true });
		expect((await states())[0]).toBe('done');
	});
});

describe('a done Cycle Day', () => {
	it('offers no Start, Skip or logging, and refuses both', async () => {
		const { world, log, sessions } = await pushOpen();
		await log(1);
		const place = await cycleDayPlace(world, 1);
		await mustFinish(world);
		expect(await openCycleDay(world, 1)).toMatchObject({
			state: 'done',
			inProgress: false,
			canStart: false,
			canSkip: false
		});
		expect(await world.training.logging(place).read()).toBeNull();
		expect(await skipCycleDay(world, 1)).toMatchObject({ ok: false });
		const { id, exerciseId } = await prescriptionIn(world, 'Push', 'Cable Fly');
		const set = {
			...NOTHING_SHOWN,
			prescriptionId: id,
			exerciseId,
			number: 2,
			weight: '20',
			count: '12'
		};
		expect(await world.training.log(place, set)).toMatchObject({ ok: false });
		expect(await sessions()).toHaveLength(1);
		expect(await world.store.read(SET.name)).toHaveLength(1);
	});

	it('shows its Sets only when it is done', async () => {
		const { world, log, boxes } = await pushOpen();
		expect(await boxes()).toBeUndefined();
		await log(1);
		expect(await boxes()).toBeUndefined();
		await mustFinish(world);
		expect(await boxes()).toEqual([
			['20 × 12', '–', '–'],
			['–', '–', '–']
		]);
		expect(await boxes(4)).toBeUndefined();
	});

	it('wins over a skip from another Device, and keeps its own name and plan', async () => {
		const { world, log, states } = await pushOpen();
		await log(1);
		await mustFinish(world);
		const place = await cycleDayPlace(world, 1);
		await world.store.write(SKIPPED_CYCLE_DAY.name, 'elsewhere', {
			...place,
			workoutDayId: 'elsewhere',
			name: 'Elsewhere'
		});
		expect(await states()).toEqual(['done', 'next', 'open', 'open']);
		const { name, exercises } = await openCycleDay(world, 1);
		expect(name).toBe('Push');
		expect(exercises).toHaveLength(2);
	});

	it('shows the finished Lifting Session that started last', async () => {
		const { world, log, boxes } = await pushOpen(['Cable Fly']);
		await log(1);
		await mustFinish(world);
		const finishedAt = world.time + HOUR;
		await copySession(world, 'early', { startedAt: world.time - HOUR, finishedAt });
		expect(await boxes()).toEqual([['20 × 12', '–', '–']]);
		await copySession(world, 'late', { startedAt: world.time + 1, finishedAt });
		expect(await boxes()).toEqual([['20 × 7', '–', '–']]);
	});

	it('is one whose Lifting Session was not finished, once a later one started', async () => {
		const { world, log, states } = await pushOpen(['Cable Fly']);
		await log(1);
		await copySession(world, 'late', { startedAt: world.time + 1, day: 4 });
		expect(await states()).toEqual(['done', 'next', 'open', 'open']);
		expect((await runningCycle(world)).inProgress?.day).toBe(4);
	});

	it('gives way to a later Lifting Session in progress there', async () => {
		const { world, log, boxes } = await pushOpen(['Cable Fly']);
		await log(1);
		await mustFinish(world);
		await copySession(world, 'late', { startedAt: world.time + 1, finishedAt: null });
		expect(await openCycleDay(world, 1)).toMatchObject({ state: 'done', inProgress: true });
		expect(await boxes()).toBeUndefined();
	});

	it('is open again in a new Cycle', async () => {
		const { world, log, states } = await pushOpen();
		await log(1);
		await mustFinish(world);
		await startCycle(world, 'Push Pull Legs', 10);
		expect(await states()).toEqual(['next', 'open', 'open', 'open']);
	});

	it('counts for the Cycle Week in which the Cycle ends early', async () => {
		const { world } = await pushOpen(['Cable Fly']);
		await givenDone(world, 1, 'Push');
		await givenDone(world, 4, 'Push');
		await givenSkipped(world, 2);
		await givenSkipped(world, 3);
		expect((await runningCycle(world)).currentWeek).toBe(2);
		await endCycle(world);
		expect(await endedEarlyOf(world, 'Push Pull Legs')).toMatchObject([{ week: 2 }]);
	});
});

describe('the Exercises of a done Cycle Day', () => {
	it('stay by name after a delete on another Device, also without a Set', async () => {
		const { world, log } = await pushOpen();
		await log(1);
		await mustFinish(world);
		await world.programs.removePrescription((await prescriptionIn(world, 'Push', 'Push-Up')).id);
		await world.store.remove(EXERCISE.name, catalogueId('Push-Up'));
		const { exercises } = await openCycleDay(world, 1);
		expect(exercises.map((row) => row.exercise)).toEqual(['Cable Fly', 'Push-Up']);
	});
});

describe('whether a Lifting Session is finished', () => {
	it('is no before the first one is finished, and yes after', async () => {
		const { world, log } = await pushOpen();
		const hasFinished = () => world.training.hasFinished.read();
		expect(await hasFinished()).toBe(false);
		await log(1);
		expect(await hasFinished()).toBe(false);
		await mustFinish(world);
		expect(await hasFinished()).toBe(true);
	});

	it('stays yes after its Program is Archived', async () => {
		const { world, log } = await pushOpen();
		await log(1);
		await mustFinish(world);
		await world.programs.archive((await runningCycle(world)).programId);
		expect(await world.training.hasFinished.read()).toBe(true);
	});
});

describe('a Lifting Session that arrived in part, because a pull stopped midway', () => {
	it.each(['cycleId', 'week', 'day', 'programId', 'workoutDayId', 'name', 'startedAt'])(
		'is hidden without its %s',
		async (missing) => {
			const { world, log, states } = await pushOpen(['Cable Fly']);
			await log(1);
			await mustFinish(world);
			const late = { day: 4, startedAt: world.time + 1 };
			await copySession(world, 'half', { ...late, [missing]: undefined });
			expect(await states()).toEqual(['done', 'next', 'open', 'open']);
			expect((await runningCycle(world)).inProgress).toBeUndefined();
		}
	);

	it('already keeps its Program from being deleted', async () => {
		const { world, log } = await pushOpen(['Cable Fly']);
		await log(1);
		const [{ id }] = await world.store.read(LIFTING_SESSION.name);
		await world.store.remove(LIFTING_SESSION.name, id);
		const { programId } = await runningCycle(world);
		await world.store.write(LIFTING_SESSION.name, 'half', { programId });
		const [planned] = await world.store.read(PLANNED_EXERCISE.name);
		await world.store.write(PLANNED_EXERCISE.name, planned.id, { parentId: 'half' });
		await world.store.remove(PROGRAM.name, programId);
		expect(await world.programs.list()).toMatchObject([{ archived: true, logged: true }]);
	});

	it.each(['exerciseId', 'sets', 'from', 'to', 'sortKey', 'supersetId'])(
		'shows no Exercise of its copied plan without its %s',
		async (missing) => {
			const { world, log, boxes } = await pushOpen(['Cable Fly']);
			await log(1);
			await mustFinish(world);
			const [{ parentId }] = await world.store.read(PLANNED_EXERCISE.name);
			const whole = {
				parentId,
				exerciseId: catalogueId('Plank'),
				sets: 2,
				from: 30,
				to: 45,
				sortKey: 'z',
				supersetId: ''
			};
			await world.store.write(PLANNED_EXERCISE.name, 'half', { ...whole, [missing]: undefined });
			expect(await boxes()).toHaveLength(1);
			await world.store.write(PLANNED_EXERCISE.name, 'half', whole);
			expect(await boxes()).toHaveLength(2);
		}
	);
});
