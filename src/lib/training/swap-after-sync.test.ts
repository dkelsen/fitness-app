import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { at, bothSync, closeSyncWorld, sharedSyncWorld } from '#lib/testing/exercise-world.js';
import { catalogueId } from '#lib/testing/exercise-catalogue.js';
import { planIn, type LastTimeWorld } from '#lib/testing/last-time-world.js';
import {
	boxesOf,
	mustClear,
	mustFinish,
	mustLog,
	openLogging
} from '#lib/testing/logging-world.js';
import { mustSwap, mustUpdate, todayAndProgram, type SwapWorld } from '#lib/testing/swap-world.js';
import { holds, openCycleDay } from '#lib/testing/training-world.js';
import {
	both,
	logsOffline,
	openOnBoth,
	type TwoDevicesWorld
} from '#lib/testing/two-devices-world.js';
import { newId } from '#lib/sync/uuid.js';
import { PRESCRIPTION_COPY, SET } from './records.js';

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

async function joined(before?: (phone: SwapWorld) => Promise<void>) {
	const world = {} as TwoDevicesWorld;
	await logsOffline(world, 'phone', '10:00:00', { day: 1, weight: 20, count: 12 });
	const { phone, laptop } = world.devices;
	await before?.(swapping(phone));
	await logsOffline(world, 'laptop', '10:00:05', { day: 1, weight: 25, count: 8 });
	await mustLog(laptop, { exercise: FLY, number: 2, weight: '25', count: '8' });
	await bothSync(world);
	for (const device of both(world)) device.time = at('10:10:00');
	return { world, phone: swapping(phone), laptop: swapping(laptop) };
}

async function undo(device: SwapWorld) {
	expect(await device.undo?.()).toEqual({ ok: true });
}

describe('a Swap in joined Lifting Sessions', () => {
	it('swaps for today and back, and keeps the Sets of both', async () => {
		const { world, phone, laptop } = await joined();
		await mustSwap(phone, FLY, BENCH);
		await bothSync(world);
		await expectBoth(world, [`${BENCH} ${OLD}`], [`${FLY} ${OLD}`]);

		await mustSwap(laptop, BENCH, FLY);
		await bothSync(world);
		await expectBoth(world, [`${FLY} ${OLD}`], [`${FLY} ${OLD}`]);
		expect(await texts(phone, FLY)).toEqual(['25 × 8', '25 × 8', '–']);
	});

	it('updates the Workout Day, and Undo puts both back', async () => {
		const { world, phone } = await joined();
		await mustUpdate(phone, FLY, BENCH, PLAN);
		await bothSync(world);
		await expectBoth(world, [`${BENCH} ${NEW}`], [`${BENCH} ${NEW}`]);

		await undo(phone);
		await bothSync(world);
		await expectBoth(world, [`${FLY} ${OLD}`], [`${FLY} ${OLD}`]);
		expect(await texts(phone, FLY)).toEqual(['25 × 8', '25 × 8', '–']);
	});

	it('keeps the plan of an Exercise that only the earlier one logged', async () => {
		const { world, laptop } = await joined(async (phone) => {
			await mustSwap(phone, FLY, BENCH);
			await mustLog(phone, { exercise: BENCH, number: 1, weight: '60', count: '9' });
		});
		await expectBoth(world, [`${FLY} ${OLD}`], [`${FLY} ${OLD}`]);

		await mustUpdate(laptop, FLY, BENCH, PLAN);
		await bothSync(world);
		await expectBoth(world, [`${BENCH} ${OLD}`], [`${BENCH} ${NEW}`]);
		expect(await texts(laptop, BENCH)).toEqual(['60 × 9', '–', '–']);

		await undo(laptop);
		await bothSync(world);
		await expectBoth(world, [`${FLY} ${OLD}`], [`${FLY} ${OLD}`]);
	});

	it('updates and undoes an Exercise that only the earlier one plans', async () => {
		const world = {} as TwoDevicesWorld;
		await openOnBoth(world);
		const { phone, laptop } = world.devices;
		await holds(phone, 'Push', ['Dips']);
		phone.time = at('10:00:00');
		await openLogging(phone, 1);
		await mustLog(phone, { exercise: 'Dips', number: 1, weight: '10', count: '9' });
		await logsOffline(world, 'laptop', '10:00:05', { day: 1, weight: 25, count: 8 });
		await bothSync(world);
		const before = await todayAndProgram(swapping(laptop), 'Push');
		expect(before.today).toHaveLength(2);

		await mustUpdate(swapping(laptop), 'Dips', BENCH, PLAN);
		await bothSync(world);
		const after = [`${FLY} ${OLD}`, `${BENCH} ${NEW}`];
		await expectBoth(world, after, after);

		await undo(swapping(laptop));
		await bothSync(world);
		await expectBoth(world, before.today, before.program);
		for (const device of both(world))
			expect(await texts(device, 'Dips')).toEqual(['10 × 9', '–', '–']);
	});

	it('takes the range of an Exercise that only the earlier one plans', async () => {
		const world = {} as TwoDevicesWorld;
		await openOnBoth(world);
		const { phone, laptop } = world.devices;
		await holds(phone, 'Push', ['Dips']);
		await planIn(phone, 'Push', 'Dips', { from: 5, to: 7 });
		phone.time = at('10:00:00');
		await openLogging(phone, 1);
		await mustLog(phone, { exercise: 'Dips', number: 1, weight: '10', count: '6' });
		await logsOffline(world, 'laptop', '10:00:05', { day: 1, weight: 25, count: 8 });
		await bothSync(world);
		await mustSwap(swapping(laptop), 'Dips', BENCH);
		const { today } = await todayAndProgram(swapping(laptop), 'Push');
		expect(today).toEqual([`${FLY} ${OLD}`, `${BENCH} 3 × 5–7 reps`]);
	});

	it('keeps the new plan at Undo when the earlier one logged the Exercise in the meantime', async () => {
		const { world, phone, laptop } = await joined((phone) => mustSwap(phone, FLY, BENCH));
		await mustSwap(laptop, FLY, BENCH);
		await mustSwap(laptop, BENCH, FLY);
		await mustUpdate(laptop, FLY, BENCH, PLAN);
		const [{ id: prescriptionCopyId }] = (await phone.store.read(PRESCRIPTION_COPY.name)).filter(
			(row) => row.exerciseId === catalogueId(BENCH)
		);
		const late = { prescriptionCopyId, number: 1, weight: 60, count: 9, savedAt: at('10:05:00') };
		await phone.store.write(SET.name, newId(), late);
		await bothSync(world);
		await undo(laptop);
		await mustSwap(laptop, FLY, BENCH);
		const { today } = await todayAndProgram(laptop, 'Push');
		expect(today).toEqual([`${BENCH} ${NEW}`]);
		expect(await texts(laptop, BENCH)).toEqual(['60 × 9', '–', '–', '–']);
	});

	it('shows no box and no Exercise for a slot that follows the Workout Day, also when done', async () => {
		const { world, phone } = await joined();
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

it('last time takes the shown place, also when only the earlier Lifting Session logged it', async () => {
	const world = {} as TwoDevicesWorld;
	await openOnBoth(world);
	const phone = swapping(world.devices.phone);
	const laptop = swapping(world.devices.laptop);
	await holds(phone, 'Push', ['Dips']);
	await bothSync(world);
	for (const device of both(world)) await openLogging(device, 1);
	phone.time = at('10:00:00');
	await mustSwap(phone, 'Dips', BENCH);
	await mustLog(phone, { exercise: BENCH, number: 1, weight: '80', count: '8' });
	laptop.time = at('10:00:05');
	await mustSwap(laptop, FLY, BENCH);
	await mustLog(laptop, { exercise: BENCH, number: 1, weight: '85', count: '6' });
	await mustSwap(laptop, BENCH, 'Dumbbell Bench Press');
	await mustSwap(laptop, 'Dips', BENCH);
	await bothSync(world);
	expect(await texts(laptop, BENCH)).toEqual(['80 × 8', '–', '–']);
	await mustFinish(laptop);
	await holds(laptop, 'Push', [BENCH]);
	await openLogging(laptop, 4);
	expect((await boxesOf(laptop, BENCH)).map((box) => box.last)).toEqual([
		'80 × 8',
		undefined,
		undefined
	]);
});

describe('clearing the only Set of the later Lifting Session', () => {
	async function laterHasOnlyDips() {
		const world = {} as TwoDevicesWorld;
		await openOnBoth(world);
		await holds(world.devices.phone, 'Push', ['Dips']);
		await bothSync(world);
		await logsOffline(world, 'phone', '10:00:00', { day: 1, weight: 20, count: 12 });
		await logsOffline(world, 'laptop', '10:00:05', { day: 1, weight: 10, count: 9 }, 'Dips');
		await bothSync(world);
		for (const device of both(world)) device.time = at('10:10:00');
		return { world, laptop: swapping(world.devices.laptop) };
	}

	it('keeps its Swap for today, and the Sets of both Exercises', async () => {
		const { world, laptop } = await laterHasOnlyDips();
		await mustSwap(laptop, FLY, BENCH);
		await mustClear(laptop, 'Dips', 1);
		await bothSync(world);
		await expectBoth(world, [`${BENCH} ${OLD}`, `Dips ${OLD}`], [`${FLY} ${OLD}`, `Dips ${OLD}`]);

		await mustSwap(laptop, BENCH, FLY);
		expect(await texts(laptop, FLY)).toEqual(['20 × 12', '–', '–']);
		await mustSwap(laptop, FLY, BENCH);
		await mustFinish(laptop);
		await bothSync(world);
		for (const device of both(world)) {
			const { results } = await openCycleDay(device, 1);
			expect(results?.[0]).toMatchObject({ exercise: BENCH, swappedOut: [{ exercise: FLY }] });
		}
	});

	it('lets the Owner log the swapped-in Exercise', async () => {
		const { world, laptop } = await laterHasOnlyDips();
		await mustSwap(laptop, FLY, BENCH);
		await mustClear(laptop, 'Dips', 1);
		await mustLog(laptop, { exercise: BENCH, number: 1, weight: '60', count: '9' });
		await bothSync(world);
		await expectBoth(world, [`${BENCH} ${OLD}`, `Dips ${OLD}`], [`${FLY} ${OLD}`, `Dips ${OLD}`]);
		for (const device of both(world))
			expect(await texts(device, BENCH)).toEqual(['60 × 9', '–', '–']);
	});

	it('still allows the Undo of a Swap that updated the Workout Day', async () => {
		const { world, laptop } = await laterHasOnlyDips();
		await mustUpdate(laptop, FLY, BENCH, PLAN);
		const undoUpdate = laptop.undo;
		await mustClear(laptop, 'Dips', 1);
		await bothSync(world);
		const after = [`${BENCH} ${NEW}`, `Dips ${OLD}`];
		await expectBoth(world, after, after);

		expect(await undoUpdate()).toEqual({ ok: true });
		await bothSync(world);
		const before = [`${FLY} ${OLD}`, `Dips ${OLD}`];
		await expectBoth(world, before, before);
	});
});

describe('a Swap with corrected Sets', () => {
	it('keeps the plan and the last numbers of the Set through an update back and its Undo', async () => {
		const { phone } = await joined();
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
