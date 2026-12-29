import { Dexie } from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { SAVE_FAILED } from '#lib/exercises/exercises.js';
import { failStorageAfterRecords } from '#lib/testing/failing-storage.js';
import {
	NOTHING_SHOWN,
	boxesOf,
	givenDone,
	inProgress,
	loggingPage,
	logSet,
	mustFinish,
	mustLog,
	openLogging,
	openRedo,
	type LoggingWorld
} from '#lib/testing/logging-world.js';
import { workoutDayNamed } from '#lib/testing/program-world.js';
import {
	cycleDayPlace,
	endCycle,
	givenRunningCycle,
	givenSkipped,
	openCycleDay,
	prescriptionIn,
	runningCycle
} from '#lib/testing/training-world.js';
import { loggingPath, pathTo, placeIn } from './cycle-day-address.js';
import { SET } from './records.js';

Dexie.dependencies.indexedDB ??= new IDBFactory();
Dexie.dependencies.IDBKeyRange ??= IDBKeyRange;

const EXERCISE = 'Cable Fly';
const CANT_LOG = "This Cycle Day can't be logged.";
const NOT_RUNNING = 'This Cycle is not running any more.';

async function pushDone(weeks = 2) {
	const world = {} as LoggingWorld;
	await givenRunningCycle(world, 'Push Pull Legs', weeks);
	await givenDone(world, 1, 'Push');
	const log = (weight: string, number = 1) =>
		logSet(world, { exercise: EXERCISE, number, weight, count: '10' });
	const offers = async (day: number, week = 1) => {
		const { canStart, canSkip, canRedo, inProgress } = await openCycleDay(world, day, week);
		return { canStart, canSkip, canRedo, inProgress };
	};
	const results = async (day: number, week = 1) =>
		(await openCycleDay(world, day, week)).results?.[0].boxes.map((box) => box.text);
	const loseSets = async (weight: number) => {
		const sets = (await world.store.read(SET.name)).filter((set) => set.weight === weight);
		await world.store.removeMany(sets.map(({ id }) => ({ recordType: SET.name, id })));
	};
	return { world, log, offers, results, loseSets };
}

const NOTHING = { canStart: false, canSkip: false, canRedo: false, inProgress: false };

describe('what a Cycle Day offers', () => {
	it('is a redo when it is done or skipped, and never with Start or Skip', async () => {
		const { world, offers } = await pushDone();
		await givenSkipped(world, 2);
		expect(await offers(1)).toEqual({ ...NOTHING, canRedo: true });
		expect(await offers(2)).toEqual({ ...NOTHING, canRedo: true });
		expect(await offers(3)).toEqual({ ...NOTHING, canStart: true, canSkip: true });
		expect(await offers(1, 2)).toEqual(NOTHING);
	});

	it('is only Resume while the redo is in progress', async () => {
		const { world, log, offers, results } = await pushDone();
		await openRedo(world, 1);
		await log('25');
		expect(await offers(1)).toEqual({ ...NOTHING, inProgress: true });
		expect(await results(1)).toBeUndefined();
	});

	it('is no redo when its Workout Day holds no Exercises now', async () => {
		const { world, offers, results } = await pushDone();
		await openRedo(world, 1);
		const { id } = await prescriptionIn(world, 'Push', EXERCISE);
		await world.programs.removePrescription(id);
		expect(await offers(1)).toEqual(NOTHING);
		expect(await results(1)).toEqual(['20 × 12', '–', '–']);
		expect(await world.training.logging(world.redo!).read()).toBeNull();
	});
});

describe('a redo', () => {
	it('uses the name of the Workout Day as it is now, and leaves the old name until its first Set', async () => {
		const { world, log } = await pushDone();
		const { id } = (await workoutDayNamed(world, 'Push')).day;
		await world.programs.renameWorkoutDay(id, 'Chest');
		await openRedo(world, 1);
		expect(await loggingPage(world)).toMatchObject({
			name: 'Chest',
			inProgress: false,
			missing: 3
		});
		expect((await openCycleDay(world, 1)).name).toBe('Push');
		await log('25');
		expect((await openCycleDay(world, 1)).name).toBe('Chest');
	});

	it('of a skipped Cycle Day starts from the Workout Day as it is now', async () => {
		const { world } = await pushDone();
		await givenSkipped(world, 2);
		const { id, from, to } = await prescriptionIn(world, 'Pull', EXERCISE);
		await world.programs.editPrescription(id, { sets: 5, from, to });
		await openRedo(world, 2);
		expect(await boxesOf(world)).toHaveLength(5);
	});

	it('shows the Sets that it replaces as last time, before and after its first Set', async () => {
		const { world, log } = await pushDone();
		await openRedo(world, 1);
		expect((await boxesOf(world)).map((box) => box.last)).toEqual([
			'20 × 12',
			undefined,
			undefined
		]);
		await log('25', 2);
		expect((await boxesOf(world)).map((box) => box.last)).toEqual([
			'20 × 12',
			undefined,
			undefined
		]);
	});

	it('leaves the old Sets as last time for the range at which they were logged', async () => {
		const { world, log } = await pushDone();
		const { id, sets, from, to } = await prescriptionIn(world, 'Push', EXERCISE);
		await world.programs.editPrescription(id, { sets, from: 4, to: 6 });
		await openRedo(world, 1);
		await log('30');
		await mustFinish(world);
		const last = async () => (await boxesOf(world))[0].last;
		await openRedo(world, 1);
		expect(await last()).toBe('30 × 10');
		await world.programs.editPrescription(id, { sets, from, to });
		expect(await last()).toBe('20 × 12');
	});

	it('can be redone again, but not from a page that was opened before it finished', async () => {
		const { world, log, results } = await pushDone();
		await openRedo(world, 1);
		const old = world.redo!;
		const [{ id, exerciseId }] = (await loggingPage(world)).exercises;
		await log('25');
		await mustFinish(world);
		const set = {
			...NOTHING_SHOWN,
			prescriptionId: id,
			exerciseId,
			number: 1,
			weight: '40',
			count: '10'
		};
		expect(await world.training.logging(old).read()).toBeNull();
		expect(await world.training.log(old, set)).toEqual({ ok: false, problem: CANT_LOG });
		await openRedo(world, 1);
		await log('30');
		await mustFinish(world);
		expect(await results(1)).toEqual(['30 × 10', '–', '–']);
	});

	it('is not what the plain address of a done Cycle Day opens', async () => {
		const { world } = await pushDone();
		const place = await cycleDayPlace(world, 1);
		expect(await world.training.logging(place).read()).toBeNull();
	});

	it('is refused while another Lifting Session is in progress', async () => {
		const { world, log, offers } = await pushDone();
		await openLogging(world, 2);
		await log('50');
		expect(await offers(1)).toEqual({ ...NOTHING, canRedo: true });
		await openRedo(world, 1);
		expect(await log('25')).toEqual({
			ok: false,
			problem: 'Pull is still in progress. Finish it before you start Push.',
			inProgress: { ...(await cycleDayPlace(world, 2)), name: 'Pull' }
		});
	});

	it('is refused after its Cycle ended early', async () => {
		const { world } = await pushDone();
		await openRedo(world, 1);
		const [{ id, exerciseId }] = (await loggingPage(world)).exercises;
		await endCycle(world);
		const set = {
			...NOTHING_SHOWN,
			prescriptionId: id,
			exerciseId,
			number: 1,
			weight: '25',
			count: '10'
		};
		expect(await world.training.log(world.redo!, set)).toEqual({ ok: false, problem: NOT_RUNNING });
	});

	it('changes nothing when the Device could not save its first Set whole', async () => {
		const { world, log, offers, results } = await pushDone();
		await openRedo(world, 1);
		const restore = failStorageAfterRecords(1);
		try {
			expect(await log('25')).toEqual({ ok: false, problem: SAVE_FAILED });
		} finally {
			restore();
		}
		expect(await offers(1)).toEqual({ ...NOTHING, canRedo: true });
		expect(await results(1)).toEqual(['20 × 12', '–', '–']);
	});
});

describe('the address of the logging page', () => {
	const readBack = (path: string) => placeIn(new URL(path, 'https://app.test').searchParams);

	it('names the result to redo, from the Cycle Day page and from a card of Home', async () => {
		const { world, log } = await pushDone();
		await openRedo(world, 1);
		const { cycleId } = world.redo!;
		const onPage = async () => readBack(loggingPath(cycleId, await openCycleDay(world, 1)));
		const onCard = async () =>
			readBack(loggingPath(cycleId, (await runningCycle(world)).weeks[0][0]));
		expect(await onPage()).toEqual(world.redo);
		await log('25');
		expect(await onPage()).toEqual(world.redo);
		expect(await onCard()).toEqual(world.redo);
	});

	it('names no result for a Cycle Day that is open', async () => {
		const { world } = await pushDone();
		const place = await cycleDayPlace(world, 2);
		const [, next] = (await runningCycle(world)).weeks[0];
		expect(loggingPath(place.cycleId, next)).toBe(pathTo('/logging', place));
	});
});

describe('a redo in an earlier Cycle Week', () => {
	it('opens Home on its Cycle Week until it finishes, and leaves the next Cycle Day as it is', async () => {
		const { world, log } = await pushDone();
		for (const day of [2, 3, 4]) await givenSkipped(world, day);
		await openRedo(world, 3, 1);
		await log('25');
		const during = await runningCycle(world);
		expect(during.currentWeek).toBe(1);
		expect(during.weeks[1][0].state).toBe('next');
		await mustFinish(world);
		expect((await runningCycle(world)).currentWeek).toBe(2);
	});
});

describe('a redo that loses its only Set', () => {
	it.each([
		[1, 'done', ['20 × 12', '–', '–']],
		[2, 'skipped', undefined]
	])('leaves Cycle Day %i %s, as before', async (day, state, shown) => {
		const { world, log, offers, results, loseSets } = await pushDone();
		await givenSkipped(world, 2);
		await openRedo(world, day);
		await log('25');
		await loseSets(25);
		expect((await openCycleDay(world, day)).state).toBe(state);
		expect(await offers(day)).toEqual({ ...NOTHING, canRedo: true });
		expect(await results(day)).toEqual(shown);
		expect(await inProgress(world)).toEqual([]);
	});

	it.each(['Home', 'the bar', 'the page of the Cycle Day'])(
		'can go on where Resume from %s opened it',
		async (from) => {
			const { world, log, loseSets } = await pushDone();
			await openRedo(world, 1);
			await log('25');
			const resumed = {
				Home: async () => (await runningCycle(world)).inProgress!,
				'the bar': async () => (await world.training.inProgress.read())!,
				'the page of the Cycle Day': async () => ({
					...(await cycleDayPlace(world, 1)),
					redoOf: (await openCycleDay(world, 1)).redoOf
				})
			}[from]!;
			world.redo = await resumed();
			await loseSets(25);
			await mustLog(world, { exercise: EXERCISE, number: 2 });
			expect(await inProgress(world)).toEqual(['Push']);
		}
	);
});

describe('a skip that is undone during its redo', () => {
	it('leaves the redo in progress', async () => {
		const { world, log, results } = await pushDone();
		await givenSkipped(world, 2);
		await openRedo(world, 2);
		await log('25');
		expect(await world.training.undoSkip(await cycleDayPlace(world, 2))).toEqual({ ok: true });
		expect(await inProgress(world)).toEqual(['Pull']);
		await mustFinish(world);
		expect(await results(2)).toEqual(['25 × 10', '–', '–']);
	});
});
