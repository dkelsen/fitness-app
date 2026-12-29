import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { at, bothSync, closeSyncWorld, sharedSyncWorld } from '#lib/testing/exercise-world.js';
import { logTexts } from '#lib/testing/last-time-world.js';
import {
	loggingPlace,
	mustClear,
	mustFinish,
	mustLog,
	openLogging,
	openRedo
} from '#lib/testing/logging-world.js';
import {
	givenPlanOfToday,
	mustSwap,
	mustUpdate,
	swap,
	swapOf,
	todayAndProgram,
	type SwapWorld as World
} from '#lib/testing/swap-world.js';
import { prescriptionIn } from '#lib/testing/training-world.js';
import { both, openOnBoth, type TwoDevicesWorld } from '#lib/testing/two-devices-world.js';

const BENCH = 'Barbell Bench Press';
const DUMBBELL = 'Dumbbell Bench Press';
const FLY = 'Cable Fly';
const PLAN = { sets: 4, from: 8, to: 10 };
const OTHER = { sets: 5, from: 4, to: 6 };
const FLY_ROW = `${FLY} 3 × 8–12 reps`;

async function today(logged?: string) {
	const world = {} as World;
	await givenPlanOfToday(world, [BENCH, FLY], { sets: 3, from: 6, to: 8 });
	if (logged) await mustLog(world, { exercise: logged, number: 1 });
	return world;
}

async function shows(world: World, row: string, program = `${BENCH} 3 × 6–8 reps`) {
	expect(await todayAndProgram(world, 'Push')).toEqual({
		today: [row, FLY_ROW],
		program: [program, FLY_ROW]
	});
}

async function edit(world: World, exercise: string, plan: typeof PLAN) {
	const { id } = await prescriptionIn(world, 'Push', exercise);
	expect(await world.programs.editPrescription(id, plan)).toEqual({ ok: true });
}

const formOf = async (world: World, from: string, to: string) =>
	world.training.swapUpdate(await loggingPlace(world), await swapOf(world, from, to)).read();

async function undoOf(world: World, from: string, to: string, plan?: typeof PLAN) {
	const done = await swapOf(world, from, to);
	await mustSwap(world, from, to, plan);
	const place = await loggingPlace(world);
	return () => world.training.undoSwap(place, done);
}

describe('a plan for today, chosen before the first Set', () => {
	it('stays when the Owner leaves, on this Cycle Day only', async () => {
		const world = await today();
		await mustSwap(world, BENCH, DUMBBELL, PLAN);
		world.leave();
		await openLogging(world, 1);
		await shows(world, `${DUMBBELL} 4 × 8–10 reps`);
		await openLogging(world, 4);
		await shows(world, `${BENCH} 3 × 6–8 reps`);
	});

	it('stays after an edit of the Workout Day, at the first Set, and after its clear', async () => {
		const world = await today();
		await mustSwap(world, BENCH, DUMBBELL, PLAN);
		await edit(world, BENCH, OTHER);
		const program = `${BENCH} 5 × 4–6 reps`;
		await shows(world, `${DUMBBELL} 4 × 8–10 reps`, program);
		await mustLog(world, { exercise: DUMBBELL, number: 1 });
		await shows(world, `${DUMBBELL} 4 × 8–10 reps`, program);
		await mustClear(world, DUMBBELL, 1);
		await shows(world, `${DUMBBELL} 4 × 8–10 reps`, program);
	});

	it('follows the Workout Day when the form was saved unchanged', async () => {
		const world = await today();
		await mustSwap(world, BENCH, DUMBBELL, { sets: 3, from: 6, to: 8 });
		await edit(world, BENCH, OTHER);
		await shows(world, `${DUMBBELL} 5 × 4–6 reps`, `${BENCH} 5 × 4–6 reps`);
	});

	it('can give the Exercise of the Workout Day another plan', async () => {
		const world = await today();
		await mustSwap(world, BENCH, DUMBBELL);
		await mustSwap(world, DUMBBELL, BENCH, PLAN);
		await shows(world, `${BENCH} 4 × 8–10 reps`);
		await mustLog(world, { exercise: FLY, number: 1 });
		await shows(world, `${BENCH} 4 × 8–10 reps`);
	});

	it('is gone after Undo, also for the next Swap to the same Exercise', async () => {
		const world = await today();
		const undo = await undoOf(world, BENCH, DUMBBELL, PLAN);
		expect(await undo()).toEqual({ ok: true });
		await shows(world, `${BENCH} 3 × 6–8 reps`);
		await mustSwap(world, BENCH, DUMBBELL);
		await shows(world, `${DUMBBELL} 3 × 6–8 reps`);
		await edit(world, BENCH, OTHER);
		await shows(world, `${DUMBBELL} 5 × 4–6 reps`, `${BENCH} 5 × 4–6 reps`);
	});

	it('works in a redo', async () => {
		const world = await today(FLY);
		await mustFinish(world);
		await openRedo(world, 1);
		await mustSwap(world, BENCH, DUMBBELL, PLAN);
		await openRedo(world, 1);
		await shows(world, `${DUMBBELL} 4 × 8–10 reps`);
	});
});

describe('a plan for today, chosen in a Lifting Session', () => {
	it('stays when the only Set is cleared', async () => {
		const world = await today(FLY);
		await mustSwap(world, BENCH, DUMBBELL, PLAN);
		await mustClear(world, FLY, 1);
		await shows(world, `${DUMBBELL} 4 × 8–10 reps`);
		expect(await world.undo?.()).toEqual({ ok: true });
		await shows(world, `${DUMBBELL} 4 × 8–10 reps`);
	});

	it('is gone after Undo, also when the only Set is cleared then', async () => {
		const world = await today(FLY);
		const undo = await undoOf(world, BENCH, DUMBBELL, PLAN);
		expect(await undo()).toEqual({ ok: true });
		await shows(world, `${BENCH} 3 × 6–8 reps`);
		await mustClear(world, FLY, 1);
		await shows(world, `${BENCH} 3 × 6–8 reps`);
	});

	it('never changes an Exercise with logged Sets', async () => {
		const world = await today(BENCH);
		await mustSwap(world, BENCH, DUMBBELL, PLAN);
		expect(await formOf(world, DUMBBELL, BENCH)).toMatchObject({
			logged: true,
			start: { sets: 3, from: 6, to: 8 }
		});
		await mustSwap(world, DUMBBELL, BENCH, OTHER);
		await shows(world, `${BENCH} 3 × 6–8 reps`);
	});
});

describe.each([undefined, FLY])('Undo brings back a plan for today, logged: %s', (logged) => {
	it('after another Swap for today', async () => {
		const world = await today(logged);
		await mustSwap(world, BENCH, DUMBBELL, PLAN);
		const undo = await undoOf(world, DUMBBELL, 'Dips', OTHER);
		await shows(world, 'Dips 5 × 4–6 reps');
		expect(await undo()).toEqual({ ok: true });
		await shows(world, `${DUMBBELL} 4 × 8–10 reps`);
	});

	it('after a Swap that updated the Workout Day, also once no Set is logged', async () => {
		const world = await today(logged);
		await mustSwap(world, BENCH, DUMBBELL, PLAN);
		await mustUpdate(world, DUMBBELL, 'Dips', OTHER);
		await shows(world, 'Dips 5 × 4–6 reps', 'Dips 5 × 4–6 reps');
		expect(await world.undo()).toEqual({ ok: true });
		await shows(world, `${DUMBBELL} 4 × 8–10 reps`);
		if (logged) await mustClear(world, FLY, 1);
		await shows(world, `${DUMBBELL} 4 × 8–10 reps`);
	});
});

it('an update of the Workout Day replaces a plan for today', async () => {
	const world = await today();
	await mustSwap(world, BENCH, DUMBBELL, PLAN);
	await mustUpdate(world, DUMBBELL, BENCH, OTHER);
	await shows(world, `${BENCH} 5 × 4–6 reps`, `${BENCH} 5 × 4–6 reps`);
});

describe.each([undefined, FLY])('the form for today, logged: %s', (logged) => {
	it('starts with the Sets and range of the Exercise that goes out', async () => {
		const world = await today(logged);
		await mustSwap(world, BENCH, DUMBBELL, PLAN);
		expect(await formOf(world, DUMBBELL, 'Dips')).toMatchObject({ timed: false, start: PLAN });
		await mustSwap(world, DUMBBELL, 'Dips');
		await shows(world, 'Dips 4 × 8–10 reps');
	});

	it('starts with 30–45 s, then with the range of the Program again', async () => {
		const world = await today(logged);
		await mustSwap(world, BENCH, DUMBBELL, PLAN);
		expect(await formOf(world, DUMBBELL, 'Plank')).toMatchObject({
			timed: true,
			start: { sets: 4, from: 30, to: 45 }
		});
		await mustSwap(world, DUMBBELL, 'Plank');
		expect(await formOf(world, 'Plank', 'Dips')).toMatchObject({
			start: { sets: 4, from: 6, to: 8 }
		});
	});
});

describe.each([undefined, FLY])(
	'the form for an Exercise that was there before, logged: %s',
	(logged) => {
		it('starts with the plan that stands there after Undo', async () => {
			const world = await today(logged);
			const undo = await undoOf(world, BENCH, DUMBBELL, PLAN);
			expect(await undo()).toEqual({ ok: true });
			const start = { sets: 3, from: 6, to: 8 };
			expect(await formOf(world, BENCH, DUMBBELL)).toMatchObject({ start });
			await mustSwap(world, BENCH, DUMBBELL, start);
			await shows(world, `${DUMBBELL} 3 × 6–8 reps`);
		});

		it('starts with the plan of the Exercise that goes out when it was swapped out', async () => {
			const world = await today(logged);
			await mustSwap(world, BENCH, DUMBBELL, PLAN);
			const form = await formOf(world, DUMBBELL, BENCH);
			expect(form).toMatchObject({ start: PLAN });
			expect(form).not.toHaveProperty('logged');
			await mustSwap(world, DUMBBELL, BENCH, PLAN);
			await shows(world, `${BENCH} 4 × 8–10 reps`);
			if (logged) await mustClear(world, FLY, 1);
			await shows(world, `${BENCH} 4 × 8–10 reps`);
		});

		it('starts with 30–45 s after Undo of other seconds', async () => {
			const world = await today(logged);
			const undo = await undoOf(world, BENCH, 'Plank', { sets: 4, from: 60, to: 90 });
			expect(await undo()).toEqual({ ok: true });
			const start = { sets: 3, from: 30, to: 45 };
			expect(await formOf(world, BENCH, 'Plank')).toMatchObject({ timed: true, start });
			await mustSwap(world, BENCH, 'Plank', start);
			await shows(world, 'Plank 3 × 30–45 s');
		});
	}
);

it('an update of the Workout Day ends the Swaps and the plan for today before it', async () => {
	const world = await today();
	await mustSwap(world, BENCH, DUMBBELL);
	await mustSwap(world, DUMBBELL, BENCH, PLAN);
	await mustSwap(world, BENCH, DUMBBELL);
	await mustUpdate(world, DUMBBELL, BENCH, OTHER);
	await shows(world, `${BENCH} 5 × 4–6 reps`, `${BENCH} 5 × 4–6 reps`);

	await mustSwap(world, BENCH, DUMBBELL);
	await edit(world, BENCH, PLAN);
	await shows(world, `${DUMBBELL} 4 × 8–10 reps`, `${BENCH} 4 × 8–10 reps`);
	await mustSwap(world, DUMBBELL, 'Dips');
	await edit(world, BENCH, OTHER);
	await shows(world, 'Dips 5 × 4–6 reps', `${BENCH} 5 × 4–6 reps`);
});

it('a plan for today stays with its place when another place had the same Exercise before', async () => {
	const world = await today();
	await mustSwap(world, BENCH, 'Dips');
	await mustSwap(world, 'Dips', BENCH, OTHER);
	world.time += 60_000;
	await mustSwap(world, FLY, 'Dips', PLAN);
	await mustSwap(world, 'Dips', DUMBBELL);
	expect(await todayAndProgram(world, 'Push')).toMatchObject({
		today: [`${BENCH} 5 × 4–6 reps`, `${DUMBBELL} 4 × 8–10 reps`]
	});
});

it('an Exercise with Sets in an older Lifting Session still takes a plan for today', async () => {
	const world = await today();
	await mustSwap(world, BENCH, DUMBBELL);
	await mustLog(world, { exercise: DUMBBELL, number: 1 });
	await mustFinish(world);
	await openLogging(world, 4);
	await mustLog(world, { exercise: FLY, number: 1 });
	await mustSwap(world, BENCH, DUMBBELL, PLAN);
	await shows(world, `${DUMBBELL} 4 × 8–10 reps`);
});

it('the form for today is filled in when the Prescription was removed', async () => {
	const world = await today(FLY);
	const { id } = await prescriptionIn(world, 'Push', BENCH);
	expect(await world.programs.removePrescription(id)).toMatchObject({ ok: true });
	expect(await formOf(world, BENCH, DUMBBELL)).toMatchObject({
		ok: false,
		onlyToday: true,
		timed: false,
		start: { sets: 3, from: 6, to: 8 }
	});
	await mustSwap(world, BENCH, DUMBBELL, PLAN);
	expect(await todayAndProgram(world, 'Push')).toEqual({
		today: [`${DUMBBELL} 4 × 8–10 reps`, FLY_ROW],
		program: [FLY_ROW]
	});
});

it('the form uses the reps of the plan of today again when the Prescription was removed', async () => {
	const world = await today(FLY);
	const { id } = await prescriptionIn(world, 'Push', BENCH);
	expect(await world.programs.removePrescription(id)).toMatchObject({ ok: true });
	await mustSwap(world, BENCH, 'Plank');
	expect(await formOf(world, 'Plank', 'Dips')).toMatchObject({
		start: { sets: 3, from: 6, to: 8 }
	});
});

it('Undo of a clear is refused when it would hide a newer plan for today', async () => {
	const world = await today(BENCH);
	await mustClear(world, BENCH, 1);
	await mustSwap(world, BENCH, DUMBBELL);
	await mustSwap(world, DUMBBELL, BENCH, PLAN);
	expect(await world.undo?.()).toEqual({
		ok: false,
		problem: 'An Exercise was swapped in the meantime.',
		final: true
	});
	await shows(world, `${BENCH} 4 × 8–10 reps`);
});

it('a form for today that is out of date is refused', async () => {
	const world = await today();
	const place = await loggingPlace(world);
	const old = await swapOf(world, BENCH, DUMBBELL);
	await mustSwap(world, BENCH, 'Dips');
	expect(await world.training.swap(place, old, PLAN)).toEqual({
		ok: false,
		problem: 'This Exercise is not in the plan any more.'
	});
	await logTexts(world, 'Dips', ['80 × 8']);
	await mustFinish(world);
	expect(await world.training.swap(place, old, PLAN)).toEqual({
		ok: false,
		problem: "This Cycle Day can't be logged."
	});
});

it('refuses an empty number', async () => {
	const world = await today();
	expect(await swap(world, BENCH, DUMBBELL, { ...PLAN, sets: undefined })).toMatchObject({
		ok: false,
		problems: { sets: 'Enter 1 to 999 Sets.' }
	});
	await shows(world, `${BENCH} 3 × 6–8 reps`);
});

describe('on two Devices', () => {
	beforeAll(async () => {
		await sharedSyncWorld();
	});
	afterAll(closeSyncWorld);

	const swapping = (device: unknown) => device as World;

	it('a plan chosen before the first Set arrives whole, and the later Swap wins whole', async () => {
		const world = {} as TwoDevicesWorld;
		await openOnBoth(world);
		const [phone, laptop] = both(world).map(swapping);
		for (const device of [phone, laptop]) await openLogging(device, 1);
		phone.time = at('10:00:00');
		await mustSwap(phone, FLY, BENCH, PLAN);
		await bothSync(world);
		const swappedTo = async (row: string) => {
			for (const device of [phone, laptop])
				expect((await todayAndProgram(device, 'Push')).today).toEqual([row]);
		};
		await swappedTo(`${BENCH} 4 × 8–10 reps`);

		laptop.time = at('10:00:05');
		await mustSwap(laptop, BENCH, FLY);
		await mustSwap(laptop, FLY, BENCH, { sets: 3, from: 8, to: 12 });
		await bothSync(world);
		await swappedTo(`${BENCH} 3 × 8–12 reps`);

		await mustLog(laptop, { exercise: BENCH, number: 1, weight: '60', count: '9' });
		await bothSync(world);
		await swappedTo(`${BENCH} 3 × 8–12 reps`);
	});
});
