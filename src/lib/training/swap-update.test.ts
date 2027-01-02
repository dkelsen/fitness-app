import { describe, expect, it } from 'vitest';
import { catalogueId } from '../testing/exercise-catalogue.js';
import { failStorageAfterRecords } from '../testing/failing-storage.js';
import {
	boxesOf,
	loggingPlace,
	mustClear,
	mustFinish,
	mustLog,
	openLogging,
	openRedo
} from '../testing/logging-world.js';
import {
	givenPlanOfToday,
	mustSwap,
	mustUpdate,
	swapAndUpdate,
	swapOf,
	todayAndProgram,
	type SwapWorld as World
} from '../testing/swap-world.js';
import { givenCycleWith, logTexts } from '../testing/last-time-world.js';
import { workoutDayNamed } from '../testing/program-world.js';
import { holds, openCycleDay, prescriptionIn } from '../testing/training-world.js';

const BENCH = 'Barbell Bench Press';
const DUMBBELL = 'Dumbbell Bench Press';
const FLY = 'Cable Fly';
const PLAN = { sets: 4, from: 8, to: 10 };

async function today(exercises: string[], logged?: string) {
	const world = {} as World;
	await givenPlanOfToday(world, exercises, { sets: 3, from: 6, to: 8 });
	if (logged) await mustLog(world, { exercise: logged, number: 1 });
	return world;
}

async function shows(world: World, now: string[], program: string[]) {
	expect(await todayAndProgram(world, 'Push')).toEqual({ today: now, program });
}

const undoSwapOf = async (world: World, from: string, to: string) => {
	const swap = await swapOf(world, from, to);
	await mustSwap(world, from, to);
	const place = await loggingPlace(world);
	return () => world.training.undoSwap(place, swap);
};

const updateOf = async (world: World, from: string, to: string) =>
	world.training.swapUpdate(await loggingPlace(world), await swapOf(world, from, to)).read();

async function edit(world: World, exercise: string, plan: typeof PLAN) {
	const { id } = await prescriptionIn(world, 'Push', exercise);
	expect(await world.programs.editPrescription(id, plan)).toEqual({ ok: true });
}

async function removeFromPush(world: World, exercise: string) {
	const { id } = await prescriptionIn(world, 'Push', exercise);
	expect(await world.programs.removePrescription(id)).toMatchObject({ ok: true });
}

async function archiveLogged(world: World, exercise: string) {
	await mustSwap(world, BENCH, exercise);
	await mustLog(world, { exercise, number: 1 });
	await mustSwap(world, exercise, BENCH);
	expect(await world.exercises.archive(catalogueId(exercise))).toEqual({ ok: true });
}

const refusal = (problem: string) => ({ ok: false, problem, final: true });
const CHANGED = refusal('Push was changed in the meantime.');

describe('a Swap that updates the Workout Day before the first Set', () => {
	it('starts nothing, and changes the next Push too', async () => {
		const world = await today([BENCH, FLY]);
		await mustUpdate(world, BENCH, DUMBBELL, PLAN);

		const held = [`${DUMBBELL} 4 × 8–10 reps`, `${FLY} 3 × 8–12 reps`];
		await shows(world, held, held);
		expect(await openCycleDay(world, 1)).toMatchObject({ canStart: true, inProgress: false });
		await openLogging(world, 4);
		await shows(world, held, held);
	});

	it('wins over a Swap for today that was undone', async () => {
		const world = await today([BENCH]);
		const undo = await undoSwapOf(world, BENCH, FLY);
		expect(await undo()).toEqual({ ok: true });
		await mustUpdate(world, BENCH, DUMBBELL, PLAN);

		await shows(world, [`${DUMBBELL} 4 × 8–10 reps`], [`${DUMBBELL} 4 × 8–10 reps`]);
	});

	it('changes a day whose own Swap was undone', async () => {
		const world = await today([BENCH]);
		await (
			await undoSwapOf(world, BENCH, FLY)
		)();
		await openLogging(world, 4);
		await mustUpdate(world, BENCH, DUMBBELL, PLAN);
		await openLogging(world, 1);

		await shows(world, [`${DUMBBELL} 4 × 8–10 reps`], [`${DUMBBELL} 4 × 8–10 reps`]);
	});

	it('leaves a day with its own Swap alone', async () => {
		const world = await today([BENCH]);
		await mustSwap(world, BENCH, FLY);
		await openLogging(world, 4);
		await mustUpdate(world, BENCH, DUMBBELL, PLAN);
		await openLogging(world, 1);

		await shows(world, [`${FLY} 4 × 8–10 reps`], [`${DUMBBELL} 4 × 8–10 reps`]);
	});

	it('takes an undone Swap for today after its own Undo', async () => {
		const world = await today([BENCH]);
		await mustUpdate(world, BENCH, DUMBBELL, PLAN);
		expect(await world.undo()).toEqual({ ok: true });
		const undo = await undoSwapOf(world, BENCH, DUMBBELL);
		await shows(world, [`${DUMBBELL} 3 × 6–8 reps`], [`${BENCH} 3 × 6–8 reps`]);
		expect(await undo()).toEqual({ ok: true });
		await shows(world, [`${BENCH} 3 × 6–8 reps`], [`${BENCH} 3 × 6–8 reps`]);
	});

	it('changes the Workout Day from what today was swapped to, and Undo goes back to both', async () => {
		const world = await today([BENCH]);
		await mustSwap(world, BENCH, FLY);
		await mustUpdate(world, FLY, DUMBBELL, PLAN);
		await shows(world, [`${DUMBBELL} 4 × 8–10 reps`], [`${DUMBBELL} 4 × 8–10 reps`]);

		expect(await world.undo()).toEqual({ ok: true });
		await shows(world, [`${FLY} 3 × 6–8 reps`], [`${BENCH} 3 × 6–8 reps`]);
	});

	it('can put the Exercise of the Workout Day back with another plan', async () => {
		const world = await today([BENCH]);
		await mustSwap(world, BENCH, FLY);
		await mustUpdate(world, FLY, BENCH, PLAN);
		await shows(world, [`${BENCH} 4 × 8–10 reps`], [`${BENCH} 4 × 8–10 reps`]);
	});

	it('is copied by the first Set, and Undo still changes both back', async () => {
		const world = await today([BENCH, FLY]);
		await mustUpdate(world, BENCH, DUMBBELL, PLAN);
		await mustLog(world, { exercise: DUMBBELL, number: 1 });
		expect(await world.undo()).toEqual({ ok: true });

		const held = [`${BENCH} 3 × 6–8 reps`, `${FLY} 3 × 8–12 reps`];
		await shows(world, held, held);
		await mustSwap(world, BENCH, DUMBBELL);
		expect((await boxesOf(world, DUMBBELL))[0].text).toBe('20 × 12');
	});
});

describe('a Swap that updates the Workout Day in a Lifting Session', () => {
	it('keeps the logged Sets with the swapped-out Exercise', async () => {
		const world = await today([BENCH], BENCH);
		await mustUpdate(world, BENCH, DUMBBELL, PLAN);
		expect((await boxesOf(world, DUMBBELL)).map(({ logged }) => logged)).toEqual(
			Array(4).fill(undefined)
		);
		expect(await world.undo()).toEqual({ ok: true });

		await shows(world, [`${BENCH} 3 × 6–8 reps`], [`${BENCH} 3 × 6–8 reps`]);
		expect((await boxesOf(world, BENCH))[0].text).toBe('20 × 12');
	});

	it('leaves the plan of an Exercise with logged Sets as it was, also after Finish', async () => {
		const world = await today([BENCH, FLY]);
		await logTexts(world, BENCH, ['80 × 8', '80 × 7', '80 × 6']);
		await mustSwap(world, BENCH, 'Push-Up');
		await mustUpdate(world, 'Push-Up', BENCH, { sets: 2, from: 10, to: 12 });

		const fly = `${FLY} 3 × 8–12 reps`;
		await shows(world, [`${BENCH} 3 × 6–8 reps`, fly], [`${BENCH} 2 × 10–12 reps`, fly]);
		await mustFinish(world);
		const { results } = await openCycleDay(world, 1);
		expect(results?.[0]).toMatchObject({ exercise: BENCH, from: 6, to: 8 });
		expect(results?.[0].boxes.map(({ text }) => text)).toEqual(['80 × 8', '80 × 7', '80 × 6']);
		await openLogging(world, 4);
		await shows(world, [`${BENCH} 2 × 10–12 reps`, fly], [`${BENCH} 2 × 10–12 reps`, fly]);
	});

	it('keeps every Set that was logged between the update and its Undo', async () => {
		const world = await today([BENCH, FLY], FLY);
		await mustSwap(world, BENCH, DUMBBELL);
		await mustSwap(world, DUMBBELL, BENCH);
		await mustSwap(world, BENCH, DUMBBELL);
		await mustUpdate(world, DUMBBELL, BENCH, PLAN);
		await logTexts(world, BENCH, ['80 × 8', '80 × 8', '80 × 8', '80 × 9']);
		expect(await world.undo()).toEqual({ ok: true });
		await mustSwap(world, DUMBBELL, BENCH);

		expect((await boxesOf(world, BENCH)).map(({ text }) => text)).toEqual([
			'80 × 8',
			'80 × 8',
			'80 × 8',
			'80 × 9'
		]);
	});

	it('gives an Exercise without logged Sets its new plan, and Undo its old one', async () => {
		const world = await today([BENCH, FLY], FLY);
		const fly = `${FLY} 3 × 8–12 reps`;
		await mustSwap(world, BENCH, DUMBBELL);
		await mustUpdate(world, DUMBBELL, BENCH, PLAN);
		await shows(world, [`${BENCH} 4 × 8–10 reps`, fly], [`${BENCH} 4 × 8–10 reps`, fly]);
		expect(await world.undo()).toEqual({ ok: true });
		await mustSwap(world, DUMBBELL, BENCH);
		await shows(world, [`${BENCH} 3 × 6–8 reps`, fly], [`${BENCH} 3 × 6–8 reps`, fly]);
	});

	it('follows the Workout Day again after its only Set is cleared', async () => {
		const world = await today([BENCH], BENCH);
		await mustUpdate(world, BENCH, DUMBBELL, PLAN);
		await mustSwap(world, DUMBBELL, BENCH);
		await mustClear(world, BENCH, 1);
		await mustUpdate(world, BENCH, DUMBBELL, PLAN);
		await openLogging(world, 4);
		await mustUpdate(world, DUMBBELL, FLY, PLAN);
		await openLogging(world, 1);

		await shows(world, [`${FLY} 4 × 8–10 reps`], [`${FLY} 4 × 8–10 reps`]);
	});

	it('refuses the Undo of a clear before it, until its own Undo', async () => {
		const world = await today([BENCH], BENCH);
		await mustClear(world, BENCH, 1);
		const undoClear = world.undo;
		await mustUpdate(world, BENCH, DUMBBELL, PLAN);
		expect(await undoClear()).toEqual(refusal('An Exercise was swapped in the meantime.'));

		expect(await world.undo()).toEqual({ ok: true });
		expect(await undoClear()).toEqual({ ok: true });
		await shows(world, [`${BENCH} 3 × 6–8 reps`], [`${BENCH} 3 × 6–8 reps`]);
		expect((await boxesOf(world, BENCH)).filter((box) => box.logged)).toHaveLength(1);
	});

	it('works in a redo, and leaves the result it replaces', async () => {
		const world = await today([BENCH], BENCH);
		await mustFinish(world);
		await openRedo(world, 1);
		await mustUpdate(world, BENCH, DUMBBELL, PLAN);

		await shows(world, [`${DUMBBELL} 4 × 8–10 reps`], [`${DUMBBELL} 4 × 8–10 reps`]);
		const { results } = await openCycleDay(world, 1);
		expect(results?.map(({ exercise }) => exercise)).toEqual([BENCH]);
	});
});

describe('the form of "Update the Workout Day"', () => {
	it('starts with the plan of today, and names the Workout Day as it is now', async () => {
		const world = await today([BENCH], BENCH);
		await edit(world, BENCH, PLAN);
		const { day } = await workoutDayNamed(world, 'Push');
		const { workoutDayId } = await prescriptionIn(world, 'Push', BENCH);
		expect(day.id).toBe(workoutDayId);
		await world.programs.renameWorkoutDay(workoutDayId, 'Chest');

		expect(await updateOf(world, BENCH, DUMBBELL)).toEqual({
			ok: true,
			day: 'Chest',
			timed: false,
			start: { sets: 3, from: 6, to: 8 }
		});
	});

	it.each([undefined, BENCH])(
		'starts with 30–45 s for a Timed Exercise, logged: %s',
		async (set) => {
			const world = await today([BENCH], set);
			expect(await updateOf(world, BENCH, 'Plank')).toMatchObject({
				timed: true,
				start: { sets: 3, from: 30, to: 45 }
			});
		}
	);

	it('starts with the range of the Workout Day when today is timed', async () => {
		const world = await today([BENCH]);
		await mustSwap(world, BENCH, 'Plank');
		expect(await updateOf(world, 'Plank', DUMBBELL)).toMatchObject({
			start: { sets: 3, from: 6, to: 8 }
		});
	});

	it('leaves only the Swap for today when the Prescription was removed', async () => {
		const world = await today([BENCH, FLY], BENCH);
		await removeFromPush(world, BENCH);
		expect(await updateOf(world, BENCH, DUMBBELL)).toMatchObject({ ok: false, onlyToday: true });
	});

	it('leaves no Swap at all when that happens before the first Set', async () => {
		const world = await today([BENCH, FLY]);
		const place = await loggingPlace(world);
		const swap = await swapOf(world, BENCH, DUMBBELL);
		await removeFromPush(world, BENCH);
		expect(await world.training.swapUpdate(place, swap).read()).toEqual({
			ok: false,
			problem: 'This Exercise is not in the plan any more.'
		});
	});
});

describe('a refused Swap that updates the Workout Day', () => {
	it('leaves the Swap for today when the Prescription was removed', async () => {
		const world = await today([BENCH, FLY], BENCH);
		await removeFromPush(world, BENCH);

		expect(await swapAndUpdate(world, BENCH, DUMBBELL, PLAN)).toEqual({
			ok: false,
			onlyToday: true,
			problem: `${BENCH} is not in Push any more. You can still swap it for this Lifting Session only.`
		});
		await mustSwap(world, BENCH, DUMBBELL);
		const fly = `${FLY} 3 × 8–12 reps`;
		await shows(world, [`${DUMBBELL} 3 × 6–8 reps`, fly], [fly]);
	});

	it.each([
		['is Archived', 'archived', 'This Exercise is Archived. Restore it first.'],
		['is in the Workout Day already', 'held', `${FLY} is already in Push.`]
	])('names the problem before the form opens: the Exercise %s', async (_what, how, problem) => {
		const world = await today(how === 'held' ? [BENCH, FLY] : [BENCH], BENCH);
		if (how === 'held') await mustSwap(world, FLY, 'Push-Up');
		else await archiveLogged(world, FLY);

		expect(await updateOf(world, BENCH, FLY)).toMatchObject({ problem });
		expect(await swapAndUpdate(world, BENCH, FLY, PLAN)).toEqual({ ok: false, problem });
	});

	it('is refused when its Program is Archived', async () => {
		const world = await today([BENCH], BENCH);
		await mustFinish(world);
		await openLogging(world, 4);
		const place = await loggingPlace(world);
		const swap = await swapOf(world, BENCH, DUMBBELL);
		const { programId } = (await workoutDayNamed(world, 'Push')).day;
		expect(await world.programs.archive(programId)).toMatchObject({ ok: true });

		const refused = { ok: false, problem: 'This Cycle is not running any more.' };
		expect(await world.training.swapUpdate(place, swap).read()).toEqual(refused);
		expect(await world.training.swapAndUpdate(place, swap, PLAN)).toEqual(refused);
	});
});

describe('Undo of a Swap that updated the Workout Day', () => {
	it('keeps a newer change of the Prescription', async () => {
		const world = await today([BENCH]);
		await mustUpdate(world, BENCH, DUMBBELL, PLAN);
		await edit(world, DUMBBELL, { sets: 5, from: 8, to: 10 });

		expect(await world.undo()).toEqual(CHANGED);
		await shows(world, [`${DUMBBELL} 5 × 8–10 reps`], [`${DUMBBELL} 5 × 8–10 reps`]);
	});

	it.each([
		['lower', { ...PLAN, from: 7 }, '7–10'],
		['upper', { ...PLAN, to: 12 }, '8–12']
	])('keeps a newer change of only the %s end of the range', async (_end, plan, range) => {
		const world = await today([BENCH]);
		await mustUpdate(world, BENCH, DUMBBELL, PLAN);
		await edit(world, DUMBBELL, plan);

		expect(await world.undo()).toEqual(CHANGED);
		const kept = [`${DUMBBELL} 4 × ${range} reps`];
		await shows(world, kept, kept);
	});

	it('keeps a newer Exercise with the same plan, set from another Cycle Day', async () => {
		const world = await today([BENCH, FLY], FLY);
		await mustUpdate(world, BENCH, DUMBBELL, PLAN);
		const undo = world.undo;
		await openLogging(world, 4);
		await mustUpdate(world, DUMBBELL, 'Dips', PLAN);

		expect(await undo()).toEqual(CHANGED);
		const kept = ['Dips 4 × 8–10 reps', `${FLY} 3 × 8–12 reps`];
		await shows(world, kept, kept);
	});

	it('gives a swapped-out Exercise its old plan back, for the Undo of an older Swap', async () => {
		const world = await today([BENCH, FLY], FLY);
		await mustSwap(world, BENCH, DUMBBELL);
		const undoOlder = await undoSwapOf(world, DUMBBELL, BENCH);
		await mustUpdate(world, BENCH, DUMBBELL, PLAN);
		expect(await world.undo()).toEqual({ ok: true });

		expect(await undoOlder()).toEqual({ ok: true });
		const fly = `${FLY} 3 × 8–12 reps`;
		await shows(world, [`${DUMBBELL} 3 × 6–8 reps`, fly], [`${BENCH} 3 × 6–8 reps`, fly]);
	});

	it('names the Exercise and the Workout Day that refuse it', async () => {
		const world = await today([BENCH, FLY]);
		await openLogging(world, 2);
		expect(await updateOf(world, FLY, DUMBBELL)).toMatchObject({ ok: true, day: 'Pull' });
		await mustUpdate(world, FLY, DUMBBELL, PLAN);
		await holds(world, 'Pull', [FLY]);
		expect(await world.undo()).toEqual(refusal(`${FLY} is already in Pull.`));
	});

	it('is refused, as a Swap is, when another Device deleted the old Exercise', async () => {
		const world = {} as World;
		await givenCycleWith(world, [BENCH], 'Push', ['Push']);
		await openLogging(world, 1);
		await mustSwap(world, BENCH, DUMBBELL);
		await mustUpdate(world, DUMBBELL, 'Dips', PLAN);
		const place = await loggingPlace(world);
		const back = await swapOf(world, 'Dips', BENCH);
		await world.store.remove('exercise', catalogueId(BENCH));
		const problem = 'This Exercise is not in the Exercise library any more.';
		expect(await world.undo()).toEqual(refusal(problem));
		expect(await world.training.swap(place, back)).toEqual({ ok: false, problem });
	});

	it('is refused when the Prescription was removed', async () => {
		const world = await today([BENCH, FLY], FLY);
		await mustUpdate(world, BENCH, DUMBBELL, PLAN);
		await removeFromPush(world, DUMBBELL);
		expect(await world.undo()).toEqual(CHANGED);
	});

	it('is refused when the old Exercise is in the Workout Day again', async () => {
		const world = await today([BENCH], BENCH);
		await mustUpdate(world, BENCH, DUMBBELL, PLAN);
		await holds(world, 'Push', [BENCH]);
		expect(await world.undo()).toEqual(refusal(`${BENCH} is already in Push.`));
	});

	it('changes nothing when the storage fails, and works the second time', async () => {
		const world = await today([BENCH], BENCH);
		await mustUpdate(world, BENCH, DUMBBELL, PLAN);
		const restore = failStorageAfterRecords(1);
		const undone = await world.undo().finally(restore);
		expect(undone).toMatchObject({ ok: false });
		expect(undone).not.toHaveProperty('final');
		await shows(world, [`${DUMBBELL} 4 × 8–10 reps`], [`${DUMBBELL} 4 × 8–10 reps`]);

		expect(await world.undo()).toEqual({ ok: true });
		await shows(world, [`${BENCH} 3 × 6–8 reps`], [`${BENCH} 3 × 6–8 reps`]);
	});
});
