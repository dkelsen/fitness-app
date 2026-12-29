import { Dexie } from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { PROGRAM } from '#lib/programs/programs.js';
import { newId } from '#lib/sync/uuid.js';
import {
	givenDone,
	givenInProgress,
	mustFinish,
	mustLog,
	openLogging,
	type LoggingWorld
} from '#lib/testing/logging-world.js';
import { programNamed } from '#lib/testing/program-world.js';
import {
	cycleDayPlace,
	endCycle,
	givenRunningCycle,
	givenSkipped,
	givenTrainableProgram,
	prescriptionIn,
	runningCycle,
	startCycle
} from '#lib/testing/training-world.js';
import { CYCLE, SKIPPED_CYCLE_DAY, type CycleDayPlace } from './records.js';

Dexie.dependencies.indexedDB ??= new IDBFactory();
Dexie.dependencies.IDBKeyRange ??= IDBKeyRange;

const PROGRAM_NAME = 'Push Pull Legs';

async function opened(weeks = 1) {
	const world = {} as LoggingWorld;
	await givenRunningCycle(world, PROGRAM_NAME, weeks);
	const { id: cycleId, programId } = await runningCycle(world);
	const home = () => world.training.home.read();
	const endedInWeeks = async () => (await world.training.endedEarly.read()).map(({ week }) => week);
	const skippedElsewhere = (place: CycleDayPlace) =>
		world.store.write(SKIPPED_CYCLE_DAY.name, newId(), {
			...place,
			workoutDayId: 'elsewhere',
			name: 'Elsewhere'
		});
	const reopenedElsewhere = async ({ cycleId, week, day }: CycleDayPlace) => {
		const skips = await world.store.read(SKIPPED_CYCLE_DAY.name);
		for (const skip of skips)
			if (skip.cycleId === cycleId && skip.week === week && skip.day === day)
				await world.store.remove(SKIPPED_CYCLE_DAY.name, skip.id);
	};
	return {
		world,
		cycleId,
		programId,
		home,
		endedInWeeks,
		skippedElsewhere,
		reopenedElsewhere
	};
}

async function finished(weeks = 1) {
	const cycle = await opened(weeks);
	for (let week = 1; week <= weeks; week++)
		for (const day of [1, 2, 3, 4]) await givenSkipped(cycle.world, day);
	return cycle;
}

describe('a finished Cycle', () => {
	it('is over only after its last Cycle Day', async () => {
		const { world, programId, home } = await opened();
		await givenDone(world, 1, 'Push');
		for (const day of [2, 3]) await givenSkipped(world, day);
		expect(await home()).toMatchObject({ cycle: { programId }, finished: undefined });
		await givenSkipped(world, 4);
		expect(await home()).toMatchObject({
			cycle: undefined,
			finished: { program: PROGRAM_NAME, pick: programId },
			startable: [{ id: programId }]
		});
	});

	it('is not marked as ended early by the next Cycle', async () => {
		const { world, cycleId, endedInWeeks, reopenedElsewhere } = await finished(2);
		await startCycle(world, PROGRAM_NAME, 10);
		expect(await endedInWeeks()).toEqual([]);
		await reopenedElsewhere({ cycleId, week: 1, day: 2 });
		expect(await endedInWeeks()).toEqual([1]);
	});

	it('does not change when the Owner ends it after all', async () => {
		const { world, cycleId, home, endedInWeeks } = await finished();
		expect(await world.training.end(cycleId)).toEqual({ ok: true });
		expect(await endedInWeeks()).toEqual([]);
		await world.training.undoSkip({ cycleId, week: 1, day: 4 });
		expect((await home()).cycle).toMatchObject({ id: cycleId });
	});

	it('gives way to the Cycle that started after it', async () => {
		const { world, home } = await finished();
		await startCycle(world, PROGRAM_NAME, 10);
		expect(await home()).toMatchObject({ cycle: { program: PROGRAM_NAME }, finished: undefined });
	});

	it('stays finished when a late Undo comes after the start of another Cycle', async () => {
		const { world, cycleId, endedInWeeks } = await finished();
		await startCycle(world, PROGRAM_NAME, 10);
		expect(await world.training.undoSkip({ cycleId, week: 1, day: 4 })).toEqual({
			ok: false,
			problem: 'Another Cycle started after this one.',
			final: true
		});
		expect(await endedInWeeks()).toEqual([]);
	});

	it('picks no Program when its own can no longer start a Cycle, but another can', async () => {
		const { world, home } = await finished();
		const other = await givenTrainableProgram(world, 'Upper Lower');
		for (const day of ['Push', 'Pull', 'Legs']) {
			const { id } = await prescriptionIn(world, day, 'Cable Fly');
			expect(await world.programs.removePrescription(id)).toMatchObject({ ok: true });
		}
		expect(await home()).toMatchObject({
			finished: { program: PROGRAM_NAME, pick: undefined },
			startable: [{ id: other }]
		});
	});

	it('has no Cycle Day to open, skip or log', async () => {
		const { world, cycleId } = await finished();
		const place = { cycleId, week: 1, day: 1 };
		expect(await world.training.cycleDay(place).read()).toBeNull();
		expect(await world.training.logging(place).read()).toBeNull();
		expect(await world.training.skipCycleDay(place)).toMatchObject({ ok: false });
	});

	it('frees the shape of its Program, and Undo locks it again', async () => {
		const { world, cycleId } = await finished();
		const isRunning = async () => (await programNamed(world, PROGRAM_NAME)).cycleRunning;
		expect(await isRunning()).toBe(false);
		await world.training.undoSkip({ cycleId, week: 1, day: 4 });
		expect(await isRunning()).toBe(true);
	});

	it('still shows when its Program is Archived, but not when it is deleted', async () => {
		const { world, programId, home } = await finished();
		await world.store.write(PROGRAM.name, programId, { archived: true });
		expect(await home()).toMatchObject({
			finished: { program: PROGRAM_NAME, pick: undefined },
			startable: []
		});
		await world.store.remove(PROGRAM.name, programId);
		expect(await home()).toEqual({ cycle: undefined, finished: undefined, startable: [] });
	});
});

describe('a Cycle with every Cycle Day done or skipped', () => {
	it('runs until the Lifting Session in progress is finished', async () => {
		const world = {} as LoggingWorld;
		await givenInProgress(world, 'Push', 1);
		const { id: cycleId } = await runningCycle(world);
		await world.store.write(CYCLE.name, cycleId, { weeks: 1 });
		for (const day of [2, 3, 4]) await givenSkipped(world, day);
		await world.store.write(SKIPPED_CYCLE_DAY.name, 'elsewhere', {
			...(await cycleDayPlace(world, 1)),
			workoutDayId: 'elsewhere',
			name: 'Elsewhere'
		});
		expect(await runningCycle(world)).toMatchObject({ inProgress: { name: 'Push' } });
		await mustFinish(world);
		expect((await world.training.home.read()).finished).toMatchObject({ program: PROGRAM_NAME });
	});

	it('counts as finished, also when it was ended early on another Device', async () => {
		const { world, cycleId, home, endedInWeeks, skippedElsewhere } = await opened();
		for (const day of [1, 2, 3]) await givenSkipped(world, day);
		await endCycle(world);
		expect(await endedInWeeks()).toEqual([1]);
		expect(await home()).toMatchObject({ cycle: undefined, finished: undefined });
		await skippedElsewhere({ cycleId, week: 1, day: 4 });
		expect(await endedInWeeks()).toEqual([]);
		expect((await home()).finished).toMatchObject({ program: PROGRAM_NAME });
	});

	it('did not end early when a newer Cycle started during its last Lifting Session', async () => {
		const { world, programId, home, endedInWeeks } = await opened();
		for (const day of [1, 2, 3]) await givenSkipped(world, day);
		await openLogging(world, 4);
		await mustLog(world, { exercise: 'Cable Fly', number: 1 });
		const newer = { programId, weeks: 1, perWeek: 4, startedAt: world.time + 1 };
		await world.store.write(CYCLE.name, newId(), newer);
		expect((await home()).cycle).toMatchObject({ currentWeek: 1, inProgress: undefined });
		expect(await endedInWeeks()).toEqual([]);
	});

	it('does not count the Cycle Days of another Cycle', async () => {
		const { world, home, skippedElsewhere } = await opened();
		for (const day of [1, 2, 3]) await givenSkipped(world, day);
		await skippedElsewhere({ cycleId: 'another', week: 1, day: 4 });
		expect((await home()).finished).toBeUndefined();
	});
});
