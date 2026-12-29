import { expect, it, describe } from 'vitest';
import { catalogueId } from '../testing/exercise-catalogue.js';
import { failStorageAfterRecords } from '../testing/failing-storage.js';
import { logTexts, shownAsLastTime } from '../testing/last-time-world.js';
import {
	boxesOf,
	finish,
	loggingPage,
	loggingPlace,
	mustClear,
	mustFinish,
	mustLog,
	openLogging,
	openRedo,
	setPlace
} from '../testing/logging-world.js';
import {
	givenPlanOfToday,
	mustSwap,
	swap,
	swapOf,
	type SwapWorld as World
} from '../testing/swap-world.js';
import {
	cycleDayPlace,
	openCycleDay,
	prescriptionIn,
	runningCycle,
	skipCycleDay
} from '../testing/training-world.js';
import { workoutDayNamed } from '../testing/program-world.js';
import { LIFTING_SESSION, PRESCRIPTION_COPY } from './records.js';

const BENCH = 'Barbell Bench Press';
const DUMBBELL = 'Dumbbell Bench Press';
const FLY = 'Cable Fly';

async function today(exercises: string[], plan?: { sets?: number; from: number; to: number }) {
	const world = {} as World;
	await givenPlanOfToday(world, exercises, plan);
	return world;
}

const plannedToday = async (world: World) =>
	(await loggingPage(world)).exercises.map(({ exercise, range }) => `${exercise} ${range}`);

const textsOf = async (world: World, exercise: string) =>
	(await boxesOf(world, exercise)).map(
		({ logged }) => logged && `${logged.weight} × ${logged.count}`
	);

async function undoOf(world: World, from: string, to: string) {
	const done = await swapOf(world, from, to);
	await mustSwap(world, from, to);
	const place = await cycleDayPlace(world, world.loggingDay);
	return () => world.training.undoSwap(place, done);
}

const onCycleDay = async (world: World, day: number) =>
	(await openCycleDay(world, day)).exercises.map(({ exercise }) => exercise);

describe('a Swap before the first Set', () => {
	it('starts no Lifting Session and leaves the other Cycle Days alone', async () => {
		const world = await today([BENCH, FLY]);
		await mustSwap(world, BENCH, DUMBBELL);

		expect((await runningCycle(world)).inProgress).toBeUndefined();
		expect(await loggingPage(world)).toMatchObject({ inProgress: false });
		expect(await openCycleDay(world, 1)).toMatchObject({ canStart: true, state: 'next' });
		expect(await onCycleDay(world, 1)).toEqual([DUMBBELL, FLY]);
		expect(await onCycleDay(world, 4)).toEqual([BENCH, FLY]);
		expect((await world.programs.list()).map(({ logged }) => logged)).toEqual([false]);
	});

	it('leaves the new Exercise free: it can change "Logged as", and it can go', async () => {
		const world = await today([BENCH]);
		await mustSwap(world, BENCH, DUMBBELL);
		const exercise = await world.exercises.find(catalogueId(DUMBBELL));

		expect(exercise && world.exercises.actionFor(exercise)).toBe('delete');
		expect(await world.exercises.remove(catalogueId(DUMBBELL))).toMatchObject({ ok: true });
		expect(await plannedToday(world)).toEqual([`${BENCH} 8–12 reps`]);
	});

	it('follows later changes of the Workout Day', async () => {
		const world = await today([BENCH, FLY]);
		await mustSwap(world, BENCH, DUMBBELL);
		const { id } = await prescriptionIn(world, 'Push', BENCH);
		await world.programs.editPrescription(id, { sets: 5, from: 4, to: 6 });

		expect(await plannedToday(world)).toEqual([`${DUMBBELL} 4–6 reps`, `${FLY} 8–12 reps`]);
		expect(await boxesOf(world, DUMBBELL)).toHaveLength(5);
	});

	it('is copied by the first Set, and can still go back to the old plan', async () => {
		const world = await today([BENCH], { from: 6, to: 8 });
		await mustSwap(world, BENCH, 'Plank');
		await mustLog(world, { exercise: 'Plank', number: 1, weight: '', count: '40' });
		await mustSwap(world, 'Plank', BENCH);

		expect(await plannedToday(world)).toEqual([`${BENCH} 6–8 reps`]);
		expect(await textsOf(world, BENCH)).toEqual([undefined, undefined, undefined]);
	});

	it('is hidden by a skip, and back after its Undo', async () => {
		const world = await today([BENCH]);
		await mustSwap(world, BENCH, DUMBBELL);
		await skipCycleDay(world, 1);
		expect(await onCycleDay(world, 1)).toEqual([BENCH]);

		await world.training.undoSkip(await cycleDayPlace(world, 1));
		expect(await onCycleDay(world, 1)).toEqual([DUMBBELL]);
	});

	it('stays when the only Set is cleared, with a Swap made after that Set', async () => {
		const world = await today([BENCH, FLY]);
		await mustSwap(world, BENCH, DUMBBELL);
		await mustLog(world, { exercise: DUMBBELL, number: 1 });
		await mustSwap(world, FLY, 'Pec Deck');
		const old = await world.store.read(LIFTING_SESSION.name);
		await mustClear(world, DUMBBELL, 1);

		expect(await loggingPage(world)).toMatchObject({ inProgress: false });
		expect(await onCycleDay(world, 1)).toEqual([DUMBBELL, 'Pec Deck']);

		const { id } = await prescriptionIn(world, 'Push', BENCH);
		await world.programs.editPrescription(id, { sets: 5, from: 4, to: 6 });
		expect((await plannedToday(world))[0]).toBe(`${DUMBBELL} 4–6 reps`);
		expect(await world.undo?.()).toEqual({ ok: true });
		expect(await plannedToday(world)).toEqual([`${DUMBBELL} 8–12 reps`, 'Pec Deck 8–12 reps']);
		expect(await textsOf(world, DUMBBELL)).toEqual(['20 × 12', undefined, undefined]);
		expect(await loggingPage(world)).toMatchObject({ inProgress: true });
		expect(await world.store.read(LIFTING_SESSION.name)).toEqual(old);
	});
});

describe('Undo of a Swap', () => {
	it('brings back the Exercise before the first Set', async () => {
		const world = await today([BENCH]);
		const undo = await undoOf(world, BENCH, DUMBBELL);
		expect(await undo()).toEqual({ ok: true });
		expect(await onCycleDay(world, 1)).toEqual([BENCH]);
	});

	it('brings back an Archived Exercise with its Sets', async () => {
		const world = await today([BENCH, FLY]);
		await logTexts(world, BENCH, ['80 × 8']);
		await world.exercises.archive(catalogueId(BENCH));
		const undo = await undoOf(world, BENCH, DUMBBELL);
		expect(await undo()).toEqual({ ok: true });
		expect(await textsOf(world, BENCH)).toEqual(['80 × 8', undefined, undefined]);
	});

	it('is refused when the plan holds another Exercise by now', async () => {
		const world = await today([BENCH]);
		const undo = await undoOf(world, BENCH, DUMBBELL);
		await mustSwap(world, DUMBBELL, FLY);
		expect(await undo()).toEqual({
			ok: false,
			problem: 'This Exercise is not in the plan any more.',
			final: true
		});
	});
});

describe('a Swap in a Lifting Session', () => {
	it('is one write', async () => {
		const world = await today([BENCH, FLY]);
		await mustLog(world, { exercise: FLY, number: 1 });
		const before = await world.store.read(PRESCRIPTION_COPY.name);
		await mustSwap(world, BENCH, DUMBBELL);
		const after = await world.store.read(PRESCRIPTION_COPY.name);
		expect(after).toHaveLength(before.length + 1);
		expect(after).toEqual(expect.arrayContaining(before));
	});

	it('counts only the boxes of the shown Exercises as missing', async () => {
		const world = await today([BENCH, FLY]);
		await logTexts(world, BENCH, ['80 × 8', '80 × 8', '80 × 8']);
		await logTexts(world, FLY, ['20 × 12']);
		expect((await loggingPage(world)).missing).toBe(2);
		await mustSwap(world, BENCH, DUMBBELL);
		expect((await loggingPage(world)).missing).toBe(5);
	});

	it('keeps the place and the letters of a Superset', async () => {
		const world = await today([BENCH, FLY, 'Pec Deck']);
		const { id } = await prescriptionIn(world, 'Push', BENCH);
		const other = await prescriptionIn(world, 'Push', FLY);
		await world.programs.joinSuperset(id, other.id);
		const letters = async () =>
			(await loggingPage(world)).exercises.map(({ label, exercise }) => `${label} ${exercise}`);

		await mustSwap(world, FLY, 'Push-Up');
		expect(await letters()).toEqual([`A1 ${BENCH}`, 'A2 Push-Up', 'B Pec Deck']);
		await mustLog(world, { exercise: BENCH, number: 1 });
		await mustSwap(world, 'Push-Up', 'Dips');
		expect(await letters()).toEqual([`A1 ${BENCH}`, 'A2 Dips', 'B Pec Deck']);
	});

	it('shows the swapped-in Exercise with its own last time', async () => {
		const world = await today([BENCH]);
		await mustSwap(world, BENCH, DUMBBELL);
		await logTexts(world, DUMBBELL, ['30 × 8']);
		await mustFinish(world);
		await openLogging(world, 2);
		expect((await shownAsLastTime(world, BENCH)).map(({ last }) => last)).toEqual([
			undefined,
			undefined,
			undefined
		]);
		await mustSwap(world, BENCH, DUMBBELL);
		expect((await shownAsLastTime(world, DUMBBELL))[0].last).toBe('30 × 8');
	});

	it('refers to the shown Exercise and to one with Sets, not to one that only passed by', async () => {
		const world = await today([FLY]);
		const actionOf = async (name: string) => {
			const exercise = await world.exercises.find(catalogueId(name));
			return exercise && world.exercises.actionFor(exercise);
		};
		await mustLog(world, { exercise: FLY, number: 1 });
		await mustSwap(world, FLY, DUMBBELL);
		await mustSwap(world, DUMBBELL, 'Dips');
		expect([await actionOf(FLY), await actionOf(DUMBBELL), await actionOf('Dips')]).toEqual([
			'archive',
			'delete',
			'archive'
		]);
	});
});

describe('a done Cycle Day', () => {
	const resultsOf = async (world: World) =>
		((await openCycleDay(world, 1)).results ?? []).map(({ exercise, boxes, swappedOut }) => ({
			exercise,
			texts: boxes.map(({ text }) => text),
			swappedOut: swappedOut.map((old) => [old.exercise, ...old.boxes.map(({ text }) => text)])
		}));

	it('shows only the logged Sets of a swapped-out Exercise, next to the one that replaced it', async () => {
		const world = await today([BENCH, FLY]);
		await logTexts(world, BENCH, ['80 × 8', '–', '75 × 8']);
		await mustSwap(world, BENCH, 'Dips');
		await mustSwap(world, 'Dips', DUMBBELL);
		await logTexts(world, DUMBBELL, ['30 × 8']);
		await mustFinish(world);

		expect(await resultsOf(world)).toEqual([
			{
				exercise: DUMBBELL,
				texts: ['30 × 8', '–', '–'],
				swappedOut: [[BENCH, '80 × 8', '75 × 8']]
			},
			{ exercise: FLY, texts: ['–', '–', '–'], swappedOut: [] }
		]);
	});
});

describe('the plan of a new Exercise', () => {
	it('takes the planned range again after seconds, before and after the first Set', async () => {
		const world = await today([BENCH, FLY], { from: 5, to: 7 });
		await mustSwap(world, BENCH, 'Plank');
		await mustSwap(world, 'Plank', DUMBBELL);
		expect((await plannedToday(world))[0]).toBe(`${DUMBBELL} 5–7 reps`);

		await mustLog(world, { exercise: FLY, number: 1 });
		await mustSwap(world, DUMBBELL, 'Side Plank');
		expect((await plannedToday(world))[0]).toBe('Side Plank 30–45 s');
		await mustSwap(world, 'Side Plank', 'Dips');
		expect((await plannedToday(world))[0]).toBe('Dips 5–7 reps');
	});

	it('takes the number of Sets of the old one in a Lifting Session', async () => {
		const world = await today([BENCH, FLY], { sets: 5, from: 6, to: 8 });
		await mustLog(world, { exercise: FLY, number: 1 });
		await mustSwap(world, BENCH, DUMBBELL);
		expect(await boxesOf(world, DUMBBELL)).toHaveLength(5);
	});
});

describe('a kept Swap to an Exercise that joins the Workout Day', () => {
	it('does not apply while the plan holds that Exercise', async () => {
		const world = await today([BENCH, FLY]);
		await mustSwap(world, BENCH, DUMBBELL);
		const { day } = await workoutDayNamed(world, 'Push');
		await world.programs.addPrescriptions(day, [catalogueId(DUMBBELL)]);
		expect(await onCycleDay(world, 1)).toEqual([BENCH, FLY, DUMBBELL]);

		await mustLog(world, { exercise: BENCH, number: 1 });
		expect(await onCycleDay(world, 1)).toEqual([BENCH, FLY, DUMBBELL]);
	});

	it('leaves the Swap of another Exercise as it is', async () => {
		const world = await today([BENCH, FLY]);
		await mustSwap(world, BENCH, DUMBBELL);
		await mustSwap(world, FLY, 'Dips');
		const { day } = await workoutDayNamed(world, 'Push');
		await world.programs.addPrescriptions(day, [catalogueId(DUMBBELL)]);
		expect(await onCycleDay(world, 1)).toEqual([BENCH, 'Dips', DUMBBELL]);
	});

	it('still applies when that Exercise was swapped out of its own place', async () => {
		const world = await today([BENCH, FLY]);
		await mustSwap(world, BENCH, DUMBBELL);
		await mustSwap(world, FLY, BENCH);
		expect(await onCycleDay(world, 1)).toEqual([DUMBBELL, BENCH]);
	});
});

describe('a Swap in a redo', () => {
	const doneTexts = async (world: World) =>
		(await openCycleDay(world, 1)).results?.map(({ exercise, boxes }) => [
			exercise,
			...boxes.map(({ text }) => text)
		]);

	async function doneToday() {
		const world = await today([BENCH, FLY]);
		await mustSwap(world, FLY, 'Pec Deck');
		await logTexts(world, BENCH, ['80 × 8']);
		await mustFinish(world);
		await openRedo(world, 1);
		return world;
	}

	it('starts from the Workout Day, not from a Swap of the old Lifting Session', async () => {
		const world = await doneToday();
		expect(await plannedToday(world)).toEqual([`${BENCH} 8–12 reps`, `${FLY} 8–12 reps`]);
	});

	it('stays when the Owner leaves, and the old result does not change', async () => {
		const world = await doneToday();
		const old = await doneTexts(world);
		await mustSwap(world, BENCH, DUMBBELL);

		expect((await runningCycle(world)).inProgress).toBeUndefined();
		expect(await doneTexts(world)).toEqual(old);
		expect(await openCycleDay(world, 1)).toMatchObject({ state: 'done', canRedo: true });
		world.leave();
		await openRedo(world, 1);
		expect(await plannedToday(world)).toEqual([`${DUMBBELL} 8–12 reps`, `${FLY} 8–12 reps`]);
	});

	it('is copied by the first Set, and shows once the redo is finished', async () => {
		const world = await doneToday();
		await mustSwap(world, BENCH, DUMBBELL);
		await logTexts(world, DUMBBELL, ['30 × 9']);
		await mustFinish(world);
		expect(await doneTexts(world)).toEqual([
			[DUMBBELL, '30 × 9', '–', '–'],
			[FLY, '–', '–', '–']
		]);
	});

	it('can be undone', async () => {
		const world = await doneToday();
		const done = await swapOf(world, BENCH, DUMBBELL);
		await mustSwap(world, BENCH, DUMBBELL);
		expect(await world.training.undoSwap(await loggingPlace(world), done)).toEqual({ ok: true });
		expect((await plannedToday(world))[0]).toBe(`${BENCH} 8–12 reps`);
	});

	it('stays when its only Set is cleared, and Undo brings the redo back', async () => {
		const world = await doneToday();
		const old = await doneTexts(world);
		await mustSwap(world, BENCH, DUMBBELL);
		await mustLog(world, { exercise: DUMBBELL, number: 1 });
		await mustClear(world, DUMBBELL, 1);

		expect(await doneTexts(world)).toEqual(old);
		await openRedo(world, 1);
		expect((await plannedToday(world))[0]).toBe(`${DUMBBELL} 8–12 reps`);
		expect(await world.undo?.()).toEqual({ ok: true });
		expect(await loggingPage(world)).toMatchObject({ inProgress: true });
		expect(await textsOf(world, DUMBBELL)).toEqual(['20 × 12', undefined, undefined]);
	});

	it('of a skipped Cycle Day leaves the skipped plan as it was', async () => {
		const world = await today([BENCH]);
		await skipCycleDay(world, 1);
		await openRedo(world, 1);
		await mustSwap(world, BENCH, DUMBBELL);
		expect(await plannedToday(world)).toEqual([`${DUMBBELL} 8–12 reps`]);
		expect(await onCycleDay(world, 1)).toEqual([BENCH]);
		expect(await openCycleDay(world, 1)).toMatchObject({ state: 'skipped' });
	});
});

describe('a clear next to a Swap', () => {
	it('gives the Set back to its own Exercise after a Swap, and leaves the new one alone', async () => {
		const world = await today([BENCH, FLY]);
		await logTexts(world, BENCH, ['80 × 8', '80 × 7']);
		await mustClear(world, BENCH, 1);
		await mustSwap(world, BENCH, DUMBBELL);
		await logTexts(world, DUMBBELL, ['30 × 9']);

		expect(await world.undo?.()).toEqual({ ok: true });
		expect(await textsOf(world, DUMBBELL)).toEqual(['30 × 9', undefined, undefined]);
		await mustSwap(world, DUMBBELL, BENCH);
		expect(await textsOf(world, BENCH)).toEqual(['80 × 8', '80 × 7', undefined]);
	});

	it('is refused from a sheet of an Exercise that was swapped out', async () => {
		const world = await today([BENCH]);
		await logTexts(world, BENCH, ['80 × 8']);
		const sheet = await setPlace(world, BENCH, 1);
		await mustSwap(world, BENCH, DUMBBELL);
		await logTexts(world, DUMBBELL, ['30 × 9']);
		const place = await loggingPlace(world);

		expect(await world.training.clear(place, sheet)).toEqual({
			ok: false,
			problem: 'This Set is not in the plan any more.'
		});
		expect(await textsOf(world, DUMBBELL)).toEqual(['30 × 9', undefined, undefined]);
	});
});

describe('Undo of a clear after a Swap', () => {
	const SWAPPED = {
		ok: false,
		problem: 'An Exercise was swapped in the meantime.',
		final: true
	};

	it.each([
		['the cleared Exercise', BENCH],
		['another Exercise', FLY]
	])('is refused when the only Set was cleared and %s was swapped', async (_, swapped) => {
		const world = await today([BENCH, FLY]);
		await logTexts(world, BENCH, ['80 × 8']);
		await mustClear(world, BENCH, 1);
		await mustSwap(world, swapped, DUMBBELL);
		expect(await world.undo()).toEqual(SWAPPED);
		expect(await textsOf(world, DUMBBELL)).toEqual([undefined, undefined, undefined]);

		await mustSwap(world, DUMBBELL, swapped);
		expect(await world.undo()).toEqual({ ok: true });
		expect(await textsOf(world, BENCH)).toEqual(['80 × 8', undefined, undefined]);
	});

	it('works after an edit of the Program, which is no Swap', async () => {
		const world = await today([BENCH, FLY]);
		await logTexts(world, BENCH, ['80 × 8']);
		await mustClear(world, BENCH, 1);
		const { id } = await prescriptionIn(world, 'Push', BENCH);
		await world.store.write('prescription', id, { exerciseId: catalogueId(DUMBBELL) });
		expect(await textsOf(world, DUMBBELL)).toEqual([undefined, undefined, undefined]);
		expect(await world.undo()).toEqual({ ok: true });
		expect(await textsOf(world, BENCH)).toEqual(['80 × 8', undefined, undefined]);
	});
});

it('a Swap with a slow clock wins over the Swap of an emptied Lifting Session', async () => {
	const world = await today([BENCH, FLY]);
	await mustLog(world, { exercise: FLY, number: 1 });
	world.time += 60_000;
	await mustSwap(world, BENCH, DUMBBELL);
	await mustClear(world, FLY, 1);

	world.time -= 60_000;
	await mustSwap(world, DUMBBELL, 'Dips');
	expect(await onCycleDay(world, 1)).toEqual(['Dips', FLY]);
});

it('a Swap on another Cycle Day leaves the Lifting Session in progress as it is', async () => {
	const world = await today([BENCH, FLY]);
	await mustLog(world, { exercise: FLY, number: 1 });
	await openLogging(world, 4);
	await mustSwap(world, BENCH, DUMBBELL);
	expect(await onCycleDay(world, 4)).toEqual([DUMBBELL, FLY]);
	expect(await onCycleDay(world, 1)).toEqual([BENCH, FLY]);
});

it('shows whether a swapped-in Exercise is Archived', async () => {
	const world = await today([BENCH]);
	await mustSwap(world, BENCH, DUMBBELL);
	const isArchived = async () => (await loggingPage(world)).exercises[0].exerciseArchived;
	expect(await isArchived()).toBe(false);
	await world.store.write('exercise', catalogueId(DUMBBELL), { archived: true });
	expect(await isArchived()).toBe(true);
});

it('refuses a Set and a Swap for an Exercise that stands in another place by now', async () => {
	const world = await today([BENCH, FLY]);
	const place = await loggingPlace(world);
	const old = await swapOf(world, BENCH, DUMBBELL);
	const set = { ...(await setPlace(world, BENCH, 1)), weight: '80', count: '8' };
	await mustSwap(world, BENCH, 'Dips');
	await mustSwap(world, FLY, BENCH);
	expect(await world.training.swap(place, old)).toEqual({
		ok: false,
		problem: 'This Exercise is not in the plan any more.'
	});
	expect(await world.training.log(place, set)).toEqual({
		ok: false,
		problem: 'This Set is not in the plan any more.'
	});
	expect(await onCycleDay(world, 1)).toEqual(['Dips', BENCH]);
});

describe('a Swap is refused', () => {
	it('for an Archived Exercise', async () => {
		const world = await today([BENCH]);
		const swapped = await swapOf(world, BENCH, FLY);
		await world.store.write('exercise', catalogueId(FLY), { archived: true });
		expect(await world.training.swap(await cycleDayPlace(world, 1), swapped)).toEqual({
			ok: false,
			problem: 'This Exercise is Archived. Restore it first.'
		});
	});

	it('on a Cycle Day that is done', async () => {
		const world = await today([BENCH]);
		const swapped = await swapOf(world, BENCH, DUMBBELL);
		await mustLog(world, { exercise: BENCH, number: 1 });
		await finish(world);
		expect(await world.training.swap(await cycleDayPlace(world, 1), swapped)).toEqual({
			ok: false,
			problem: "This Cycle Day can't be logged."
		});
	});

	it('while its Program is Archived, and works again after a restore', async () => {
		const world = await today([BENCH, FLY]);
		await mustLog(world, { exercise: FLY, number: 1 });
		const swapped = await swapOf(world, BENCH, DUMBBELL);
		const place = await loggingPlace(world);
		const [{ id }] = await world.programs.list();
		await world.store.write('program', id, { archived: true });
		expect(await world.training.swap(place, swapped)).toEqual({
			ok: false,
			problem: 'This Cycle is not running any more.'
		});
		await world.programs.restore(id);
		expect(await world.training.swap(place, swapped)).toEqual({ ok: true });
	});

	it('when the storage fails, with nothing changed', async () => {
		const world = await today([BENCH]);
		const restore = failStorageAfterRecords(0);
		const swapped = await swap(world, BENCH, DUMBBELL).finally(restore);
		expect(swapped).toMatchObject({ ok: false });
		expect(await onCycleDay(world, 1)).toEqual([BENCH]);
	});
});

it('refuses a Set for an Exercise that another Device swapped out', async () => {
	const world = await today([BENCH]);
	const set = { ...(await setPlace(world, BENCH, 1)), weight: '80', count: '8' };
	await mustSwap(world, BENCH, DUMBBELL);
	expect(await world.training.log(await cycleDayPlace(world, 1), set)).toEqual({
		ok: false,
		problem: 'This Set is not in the plan any more.'
	});
});

it('shows the old Exercise until the new row has arrived whole', async () => {
	const world = await today([BENCH, FLY]);
	await mustLog(world, { exercise: FLY, number: 1 });
	const [{ parentId }] = await world.store.read(PRESCRIPTION_COPY.name);
	const { id } = await prescriptionIn(world, 'Push', BENCH);
	await world.store.write(PRESCRIPTION_COPY.name, '0193b3a0-0000-7000-8000-00000000abcd', {
		parentId,
		prescriptionId: id,
		swappedInAt: world.time + 1000
	});
	expect(await onCycleDay(world, 1)).toEqual([BENCH, FLY]);
});
