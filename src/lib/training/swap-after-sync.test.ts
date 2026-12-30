import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { at, bothSync, closeSyncWorld, sharedSyncWorld } from '#lib/testing/exercise-world.js';
import type { LastTimeWorld } from '#lib/testing/last-time-world.js';
import { boxesOf, mustFinish, mustLog, openLogging } from '#lib/testing/logging-world.js';
import { mustSwap, mustUpdate, todayAndProgram, type SwapWorld } from '#lib/testing/swap-world.js';
import { openCycleDay } from '#lib/testing/training-world.js';
import { both, logsOffline, type TwoDevicesWorld } from '#lib/testing/two-devices-world.js';

beforeAll(async () => {
	await sharedSyncWorld();
});

afterAll(closeSyncWorld);

const FLY = 'Cable Fly';
const BENCH = 'Barbell Bench Press';
const PLAN = { sets: 4, from: 5, to: 7 };
const OLD = '3 × 8–12 reps';
const NEW = '4 × 5–7 reps';

const swapping = (device: LastTimeWorld) => device as SwapWorld;

const texts = async (device: LastTimeWorld, exercise: string) =>
	(await boxesOf(device, exercise)).map((box) => (box.logged ? box.text : '–'));

async function expectBoth(world: TwoDevicesWorld, today: string[], program: string[]) {
	for (const device of both(world))
		expect(await todayAndProgram(swapping(device), 'Push')).toEqual({ today, program });
}

async function loggedOnBoth() {
	const world = {} as TwoDevicesWorld;
	await logsOffline(world, 'phone', '10:00:00', { day: 1, weight: 20, count: 12 });
	await bothSync(world);
	const { phone, laptop } = world.devices;
	await openLogging(laptop, 1);
	laptop.time = at('10:00:05');
	for (const number of [1, 2])
		await mustLog(laptop, { exercise: FLY, number, weight: '25', count: '8' });
	await bothSync(world);
	for (const device of both(world)) device.time = at('10:10:00');
	return { world, phone: swapping(phone), laptop: swapping(laptop) };
}

async function undo(device: SwapWorld) {
	expect(await device.undo?.()).toEqual({ ok: true });
}

describe('a Swap in a Lifting Session on two Devices', () => {
	it('swaps for today and back, and keeps the Sets of both Devices', async () => {
		const { world, phone, laptop } = await loggedOnBoth();
		await mustSwap(phone, FLY, BENCH);
		await bothSync(world);
		await expectBoth(world, [`${BENCH} ${OLD}`], [`${FLY} ${OLD}`]);

		await mustSwap(laptop, BENCH, FLY);
		await bothSync(world);
		await expectBoth(world, [`${FLY} ${OLD}`], [`${FLY} ${OLD}`]);
		expect(await texts(phone, FLY)).toEqual(['25 × 8', '25 × 8', '–']);
	});

	it('updates the Workout Day, and Undo puts both back', async () => {
		const { world, phone } = await loggedOnBoth();
		await mustUpdate(phone, FLY, BENCH, PLAN);
		await bothSync(world);
		await expectBoth(world, [`${BENCH} ${NEW}`], [`${BENCH} ${NEW}`]);

		await undo(phone);
		await bothSync(world);
		await expectBoth(world, [`${FLY} ${OLD}`], [`${FLY} ${OLD}`]);
		expect(await texts(phone, FLY)).toEqual(['25 × 8', '25 × 8', '–']);
	});

	it('keeps the new plan at Undo when the other Device logged the Exercise in the meantime', async () => {
		const { world, phone, laptop } = await loggedOnBoth();
		await mustSwap(laptop, FLY, BENCH);
		await bothSync(world);
		await mustSwap(laptop, BENCH, FLY);
		await mustUpdate(laptop, FLY, BENCH, PLAN);
		await mustLog(phone, { exercise: BENCH, number: 1, weight: '60', count: '9' });
		await bothSync(world);
		await undo(laptop);
		await mustSwap(laptop, FLY, BENCH);
		const { today } = await todayAndProgram(laptop, 'Push');
		expect(today).toEqual([`${BENCH} ${NEW}`]);
		expect(await texts(laptop, BENCH)).toEqual(['60 × 9', '–', '–', '–']);
	});

	it('shows no box and no Exercise for a slot that follows the Workout Day, also when done', async () => {
		const { world, phone } = await loggedOnBoth();
		await mustUpdate(phone, FLY, BENCH, PLAN);
		await mustLog(phone, { exercise: BENCH, number: 1, weight: '60', count: '9' });
		await mustFinish(phone);
		await bothSync(world);
		for (const device of both(world)) {
			const { results } = await openCycleDay(device, 1);
			expect(
				results?.map(({ exercise, swappedOut }) => [
					exercise,
					swappedOut.map((one) => one.exercise)
				])
			).toEqual([[BENCH, [FLY]]]);
		}
	});
});

describe('a Swap with corrected Sets', () => {
	it('keeps the plan and the last numbers of the Set through an update back and its Undo', async () => {
		const { phone } = await loggedOnBoth();
		await mustLog(phone, { exercise: FLY, number: 1, weight: '30', count: '10' });
		await mustUpdate(phone, FLY, BENCH, PLAN);
		await mustUpdate(phone, BENCH, FLY, PLAN);
		expect(await todayAndProgram(phone, 'Push')).toEqual({
			today: [`${FLY} ${OLD}`],
			program: [`${FLY} ${NEW}`]
		});
		expect(await texts(phone, FLY)).toEqual(['30 × 10', '25 × 8', '–']);
		await undo(phone);
		await mustSwap(phone, BENCH, FLY);
		expect(await texts(phone, FLY)).toEqual(['30 × 10', '25 × 8', '–']);
	});
});
