import { Dexie } from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import {
	givenDone,
	givenInProgress,
	logSet,
	mustFinish,
	mustLog,
	openLogging,
	openRedo,
	type LoggingWorld
} from '#lib/testing/logging-world.js';
import { idOfProgram, programNamed } from '#lib/testing/program-world.js';
import {
	cycleDayPlace,
	endCycle,
	givenRunningCycle,
	givenTrainableProgram,
	openCycleDay,
	runningCycle,
	startCycle
} from '#lib/testing/training-world.js';

Dexie.dependencies.indexedDB ??= new IDBFactory();
Dexie.dependencies.IDBKeyRange ??= IDBKeyRange;

const PPL = 'Push Pull Legs';
const UPPER = 'Upper Lower';

async function pushInProgress() {
	const world = {} as LoggingWorld;
	await givenTrainableProgram(world, UPPER);
	await givenInProgress(world, 'Push');
	const push = { ...(await cycleDayPlace(world, 1)), name: 'Push' };
	const refusal = (step: string) => ({
		ok: false,
		problem: `Push is still in progress. Finish it before you ${step}.`,
		inProgress: push
	});
	return { world, push, refusal, id: await idOfProgram(world, PPL) };
}

describe('a step that needs the Lifting Session finished first', () => {
	it('is refused with the Lifting Session, and changes nothing', async () => {
		const { world, refusal, id } = await pushInProgress();
		const before = await runningCycle(world);
		expect(await endCycle(world)).toEqual(refusal('end the Cycle'));
		expect(await startCycle(world, UPPER, 8)).toEqual(refusal('start a new Cycle'));
		expect(await startCycle(world, PPL, 8)).toEqual(refusal('start a new Cycle'));
		expect(await world.programs.archive(id)).toEqual(refusal(`archive ${PPL}`));
		await openLogging(world, 2);
		expect(await logSet(world, { exercise: 'Cable Fly', number: 1 })).toEqual(
			refusal('start Pull')
		);
		expect(await runningCycle(world)).toEqual(before);
		expect(await programNamed(world, PPL)).toMatchObject({ archived: false });
	});

	it.each([
		['ending the Cycle', (world: LoggingWorld) => endCycle(world)],
		['starting a Cycle', (world: LoggingWorld) => startCycle(world, UPPER, 8)],
		[
			'archiving the Program',
			async (world: LoggingWorld) => world.programs.archive(await idOfProgram(world, PPL))
		]
	])('allows %s once it is finished', async (_what, step) => {
		const { world } = await pushInProgress();
		await mustFinish(world);
		expect(await step(world)).toMatchObject({ ok: true });
	});

	it('gives the redo that is in progress', async () => {
		const world = {} as LoggingWorld;
		await givenRunningCycle(world, PPL);
		await givenDone(world, 1, 'Push');
		const { redoOf } = await openCycleDay(world, 1);
		await openRedo(world, 1);
		await mustLog(world, { exercise: 'Cable Fly', number: 1 });
		expect(redoOf).toBeDefined();
		expect(await endCycle(world)).toMatchObject({ inProgress: { name: 'Push', redoOf } });
	});
});

describe('archiving during a Lifting Session', () => {
	it('is allowed for a Program that is not the one in the Cycle', async () => {
		const world = {} as LoggingWorld;
		await givenRunningCycle(world, UPPER);
		await givenDone(world, 1, 'Upper');
		await givenInProgress(world, 'Push');
		expect(await world.programs.archive(await idOfProgram(world, UPPER))).toEqual({ ok: true });
	});

	it('is refused too as the Undo of a Restore', async () => {
		const { world, refusal, id } = await pushInProgress();
		await world.store.write('program', id, { archived: true });
		await world.programs.restore(id);
		expect(await world.programs.undoRestore(id)).toEqual(refusal(`archive ${PPL}`));
		await mustFinish(world);
		expect(await world.programs.undoRestore(id)).toEqual({ ok: true });
	});
});

describe('the page of a Cycle Day', () => {
	it('names the Lifting Session in progress on another Cycle Day only', async () => {
		const { world, push } = await pushInProgress();
		expect(await openCycleDay(world, 1)).toMatchObject({ blockedBy: undefined });
		expect(await openCycleDay(world, 2)).toMatchObject({ canStart: true, blockedBy: push });
		await mustFinish(world);
		expect(await openCycleDay(world, 2)).toMatchObject({ canStart: true, blockedBy: undefined });
	});
});
