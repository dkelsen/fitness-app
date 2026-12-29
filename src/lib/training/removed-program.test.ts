import { Dexie } from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import {
	boxesOf,
	clearSet,
	givenDone,
	givenInProgress,
	loggingPage,
	logSet,
	mustFinish,
	mustClear,
	mustLog,
	openLogging,
	type LoggingWorld
} from '#lib/testing/logging-world.js';
import {
	changesWritten,
	idOfProgram,
	keepChangeLog,
	programNamed
} from '#lib/testing/program-world.js';
import {
	cycleDayPlace,
	endCycle,
	endedEarlyOf,
	givenRunningCycle,
	givenSkipped,
	givenTrainableProgram,
	openCycleDay,
	runningCycle,
	startCycle
} from '#lib/testing/training-world.js';

Dexie.dependencies.indexedDB ??= new IDBFactory();
Dexie.dependencies.IDBKeyRange ??= IDBKeyRange;

const PPL = 'Push Pull Legs';
const UPPER = 'Upper Lower';
const REFUSED = { ok: false, problem: 'This Cycle is not running any more.' };

type Removal = 'deleted' | 'Archived';

async function cycleOf(removal: Removal) {
	const world = {} as LoggingWorld;
	await givenRunningCycle(world, PPL);
	if (removal === 'Archived') await givenDone(world, 1, 'Push');
	const programId = await idOfProgram(world, PPL);
	const remove = async () => {
		const { programs } = world;
		const removed = await (removal === 'deleted'
			? programs.remove(programId)
			: programs.archive(programId));
		if (!removed.ok) throw new Error(removed.problem);
	};
	return { world, programId, remove, restore: () => world.programs.restore(programId) };
}

async function archivedWhileLogging() {
	const world = {} as LoggingWorld;
	await givenInProgress(world, 'Push');
	const { id: cycleId, programId } = await runningCycle(world);
	const place = { cycleId, week: 1, day: 1 };
	const [{ id: prescriptionId, exerciseId }] = (await loggingPage(world)).exercises;
	const set = { prescriptionId, exerciseId, number: 2, weight: '25', count: '10' };
	await world.store.write('program', programId, { archived: true });
	return { world, programId, place, set };
}

describe.each<Removal>(['deleted', 'Archived'])('a Cycle whose Program is %s', (removal) => {
	it('has no Cycle Day to open or log, and comes back whole', async () => {
		const { world, remove, restore } = await cycleOf(removal);
		await givenSkipped(world, 2);
		const place = await cycleDayPlace(world, 3);
		const before = await runningCycle(world);
		const day = await openCycleDay(world, 3);
		await remove();
		expect((await world.training.home.read()).cycle).toBeUndefined();
		expect(await world.training.cycleDay(place).read()).toBeNull();
		expect(await world.training.logging(place).read()).toBeNull();
		expect(await restore()).toEqual({ ok: true });
		expect(await runningCycle(world)).toEqual(before);
		expect(await openCycleDay(world, 3)).toEqual(day);
	});

	it('is not written to, and does not count as ended early', async () => {
		const { world, programId, remove, restore } = await cycleOf(removal);
		await keepChangeLog(world);
		await remove();
		await restore();
		const written = await changesWritten(world);
		expect(new Set(written.map((change) => change.recordId))).toEqual(new Set([programId]));
		await remove();
		expect(await world.training.endedEarly.read()).toEqual([]);
	});

	it('refuses to log, finish, skip, undo a skip and end, and changes nothing', async () => {
		const { world, remove, restore } = await cycleOf(removal);
		await givenSkipped(world, 2);
		const [skipped, open] = [await cycleDayPlace(world, 2), await cycleDayPlace(world, 3)];
		await openLogging(world, 3);
		const [{ id, exerciseId }] = (await loggingPage(world)).exercises;
		const before = await runningCycle(world);
		await remove();
		const { training } = world;
		const set = { prescriptionId: id, exerciseId, number: 1, weight: '20', count: '12' };
		expect(await training.log(open, set)).toEqual(REFUSED);
		expect(await training.finish(open)).toEqual(REFUSED);
		expect(await training.skip(open)).toEqual(REFUSED);
		expect(await training.undoSkip(skipped)).toEqual(REFUSED);
		expect(await training.end(open.cycleId)).toEqual(REFUSED);
		await restore();
		expect(await runningCycle(world)).toEqual(before);
	});

	it('gives way to a Cycle that starts meanwhile, also after that one ends', async () => {
		const { world, programId, remove, restore } = await cycleOf(removal);
		await givenTrainableProgram(world, UPPER);
		await remove();
		expect(await startCycle(world, UPPER, 8)).toMatchObject({ ok: true });
		const { id } = await runningCycle(world);
		await restore();
		expect(await runningCycle(world)).toMatchObject({ id, program: UPPER });
		expect(await endedEarlyOf(world, PPL)).toMatchObject([{ programId, week: 1 }]);
		expect((await programNamed(world, PPL)).cycleRunning).toBe(false);
		await world.training.end(id);
		expect((await world.training.home.read()).cycle).toBeUndefined();
	});

	it('locks the shape of its Program again after it comes back', async () => {
		const { world, remove, restore } = await cycleOf(removal);
		await remove();
		await restore();
		expect((await programNamed(world, PPL)).cycleRunning).toBe(true);
	});
});

describe('a Lifting Session in progress whose Program is Archived on another Device', () => {
	it('is not in progress, and refuses a Set and Finish', async () => {
		const { world, place, set } = await archivedWhileLogging();
		expect(await world.training.inProgress.read()).toBeNull();
		expect((await programNamed(world, PPL)).cycleRunning).toBe(false);
		expect(await world.training.log(place, set)).toEqual(REFUSED);
		expect(await world.training.finish(place)).toEqual(REFUSED);
	});

	it('is in progress again with its Sets after Restore', async () => {
		const { world, programId } = await archivedWhileLogging();
		await world.programs.restore(programId);
		expect(await world.training.inProgress.read()).toMatchObject({ name: 'Push', week: 1, day: 1 });
		expect((await boxesOf(world)).map((box) => box.logged !== undefined)).toEqual([
			true,
			false,
			false
		]);
		expect(await logSet(world, { exercise: 'Cable Fly', number: 2 })).toEqual({ ok: true });
	});

	it('still counts for last time in the Cycle of another Program', async () => {
		const { world } = await archivedWhileLogging();
		await givenTrainableProgram(world, UPPER);
		await startCycle(world, UPPER, 8);
		await openLogging(world, 1);
		expect((await boxesOf(world))[0].last).toBe('20 × 12');
	});
});

describe('a Cycle whose last open Cycle Day is in progress when its Program is Archived', () => {
	async function lastDayOpen() {
		const world = {} as LoggingWorld;
		await givenRunningCycle(world, PPL, 1);
		for (const day of [1, 2, 3]) await givenSkipped(world, day);
		await openLogging(world, 4);
		await mustLog(world, { exercise: 'Cable Fly', number: 1 });
		const { id: cycleId, programId } = await runningCycle(world);
		const archive = () => world.store.write('program', programId, { archived: true });
		return { world, cycleId, programId, archive };
	}

	it('is not finished, and goes on after Restore', async () => {
		const { world, cycleId, programId, archive } = await lastDayOpen();
		await archive();
		expect(await world.training.home.read()).toMatchObject({
			cycle: undefined,
			finished: undefined
		});
		await world.programs.restore(programId);
		expect(await runningCycle(world)).toMatchObject({ id: cycleId, inProgress: { name: 'Push' } });
		await mustFinish(world);
		expect((await world.training.home.read()).finished).toMatchObject({ program: PPL });
	});

	it('ends early when another Cycle starts, also after Restore and a Set in the new Cycle', async () => {
		const { world, cycleId, programId, archive } = await lastDayOpen();
		await givenTrainableProgram(world, UPPER);
		await archive();
		expect(await startCycle(world, UPPER, 8)).toMatchObject({ ok: true });
		const early = [{ id: cycleId, programId, week: 1 }];
		expect(await world.training.endedEarly.read()).toEqual(early);
		await world.programs.restore(programId);
		await openLogging(world, 1);
		await mustLog(world, { exercise: 'Cable Fly', number: 1 });
		expect(await world.training.endedEarly.read()).toEqual(early);
		expect(await runningCycle(world)).toMatchObject({ program: UPPER });
	});

	it('stays finished when it was finished before, also after another Cycle starts', async () => {
		const { world, archive } = await lastDayOpen();
		await givenTrainableProgram(world, UPPER);
		await mustFinish(world);
		await archive();
		expect((await world.training.home.read()).finished).toMatchObject({ program: PPL });
		await startCycle(world, UPPER, 8);
		expect(await world.training.endedEarly.read()).toEqual([]);
	});
});

describe('a cleared Set whose Program is removed', () => {
	it.each<Removal>(['deleted', 'Archived'])(
		'does not come back while the Program is %s, and does after Restore',
		async (removal) => {
			const { world, remove, restore } = await cycleOf(removal);
			await openLogging(world, 2);
			await mustLog(world, { exercise: 'Cable Fly', number: 1 });
			await mustClear(world, 'Cable Fly', 1);
			await remove();
			expect(await world.undo()).toEqual({ ...REFUSED, final: true });
			await restore();
			expect(await world.training.inProgress.read()).toBeNull();
			expect(await world.undo()).toEqual({ ok: true });
			expect(await world.training.inProgress.read()).toMatchObject({ day: 2, name: 'Pull' });
			expect((await boxesOf(world))[0].text).toBe('20 × 12');
		}
	);

	it('can not be cleared while the Program is Archived', async () => {
		const { world, programId, place, set } = await archivedWhileLogging();
		expect(await world.training.clear(place, { ...set, number: 1 })).toEqual(REFUSED);
		await world.programs.restore(programId);
		expect(await clearSet(world, 'Cable Fly', 1)).toMatchObject({ ok: true });
	});
});

describe('ending a Cycle with nothing left to end', () => {
	it('is no problem, also when its Program is Archived', async () => {
		const { world, remove } = await cycleOf('Archived');
		const { id } = await runningCycle(world);
		await endCycle(world);
		await remove();
		expect(await world.training.end(id)).toEqual({ ok: true });
	});
});
