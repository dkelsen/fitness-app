import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { catalogueId } from '#lib/testing/exercise-catalogue.js';
import { at, closeSyncWorld, sharedSyncWorld } from '#lib/testing/exercise-world.js';
import type { LastTimeWorld } from '#lib/testing/last-time-world.js';
import {
	boxesOf,
	loggingPage,
	mustClear,
	mustFinish,
	mustLog,
	openLogging,
	openRedo
} from '#lib/testing/logging-world.js';
import type { SyncResponse } from '#lib/sync/protocol.js';
import { mustSwap, type SwapWorld } from '#lib/testing/swap-world.js';
import { cycleDayPlace, openCycleDay } from '#lib/testing/training-world.js';
import {
	both,
	logsOffline,
	openDevice,
	openOnBoth,
	type TwoDevicesWorld
} from '#lib/testing/two-devices-world.js';

beforeAll(async () => {
	await sharedSyncWorld();
});

afterAll(closeSyncWorld);

const FLY = 'Cable Fly';
const DIPS = 'Dips';
const FIRST = { day: 1, weight: 20, count: 12 };
const ORDERS = [['phone', 'laptop'] as const, ['laptop', 'phone'] as const];

async function syncFrom(world: TwoDevicesWorld, [first, second]: readonly [string, string]) {
	for (const on of [first, second, first]) await world.devices[on].store.sync();
}

async function log(
	device: LastTimeWorld,
	time: string,
	number: number,
	text: string,
	exercise = FLY
) {
	device.time = at(time);
	const [weight, count] = text.split(' × ');
	await mustLog(device, { exercise, number, weight, count });
}

async function clear(device: LastTimeWorld, time: string, number: number, exercise = FLY) {
	device.time = at(time);
	await mustClear(device, exercise, number);
}

const texts = async (device: LastTimeWorld, exercise = FLY) =>
	(await boxesOf(device, exercise)).map((box) => (box.logged ? box.text : '–'));

async function shared(order: readonly [string, string] = ORDERS[0]) {
	const world = {} as TwoDevicesWorld;
	await logsOffline(world, 'phone', '10:00:00', FIRST);
	const sync = () => syncFrom(world, order);
	await sync();
	const { phone, laptop } = world.devices;
	await openLogging(laptop, 1);
	const expectBoth = async (expected: string[]) => {
		for (const device of both(world)) expect(await texts(device)).toEqual(expected);
	};
	return { world, phone, laptop, sync, expectBoth };
}

async function fewerSetsLater(order: readonly [string, string]) {
	const { world, phone, laptop, sync } = await shared(order);
	phone.time = at('10:05:00');
	await mustSwap(phone as SwapWorld, FLY, DIPS, { sets: 3, from: 8, to: 12 });
	await log(phone, '10:06:00', 3, '20 × 9', DIPS);
	laptop.time = at('10:05:05');
	await mustSwap(laptop as SwapWorld, FLY, DIPS, { sets: 2, from: 8, to: 12 });
	await log(laptop, '10:06:05', 1, '25 × 8', DIPS);
	await sync();
	return { world, phone, laptop, sync };
}

describe.each(ORDERS)('when the %s syncs before the %s', (...order) => {
	it('a correction wins over an earlier clear on the other Device', async () => {
		const { phone, laptop, sync, expectBoth } = await shared(order);
		await clear(phone, '10:10:00', 1);
		await log(laptop, '10:10:05', 1, '22.5 × 9');
		await sync();
		await expectBoth(['22.5 × 9', '–', '–']);
		await clear(phone, '10:20:00', 1);
		await sync();
		await expectBoth(['–', '–', '–']);
	});

	it('a clear wins over an earlier correction on the other Device', async () => {
		const { phone, laptop, sync, expectBoth } = await shared(order);
		await log(phone, '10:01:00', 2, '20 × 11');
		await sync();
		await log(laptop, '10:10:00', 2, '22.5 × 9');
		await clear(phone, '10:10:05', 2);
		await sync();
		await expectBoth(['20 × 12', '–', '–']);
		await log(laptop, '10:20:00', 2, '15 × 15');
		await sync();
		await expectBoth(['20 × 12', '15 × 15', '–']);
	});

	it('the last clear of a box counts, not the first', async () => {
		const { phone, laptop, sync, expectBoth } = await shared(order);
		await log(phone, '10:01:00', 2, '20 × 11');
		await sync();
		await clear(phone, '10:10:00', 2);
		await log(laptop, '10:12:00', 2, '22.5 × 9');
		await log(phone, '10:11:00', 2, '15 × 15');
		await clear(phone, '10:13:00', 2);
		await sync();
		await expectBoth(['20 × 12', '–', '–']);
	});

	it('Undo of a clear brings back the correction that the other Device made before it', async () => {
		const { phone, laptop, sync, expectBoth } = await shared(order);
		await log(laptop, '10:10:00', 1, '22.5 × 9');
		await clear(phone, '10:10:05', 1);
		await sync();
		phone.time = at('10:20:00');
		expect(await phone.undo()).toEqual({ ok: true });
		await sync();
		await expectBoth(['22.5 × 9', '–', '–']);
	});

	it('Undo of a clear is refused when the other Device corrected the Set after it', async () => {
		const { phone, laptop, sync, expectBoth } = await shared(order);
		await clear(phone, '10:10:00', 1);
		await log(laptop, '10:10:05', 1, '22.5 × 9');
		await sync();
		expect(await phone.undo()).toEqual({
			ok: false,
			problem: 'This Set was logged again.',
			final: true
		});
		await expectBoth(['22.5 × 9', '–', '–']);
	});

	it('of two corrections the later one shows whole, and one clear leaves neither', async () => {
		const { phone, laptop, sync, expectBoth } = await shared(order);
		await log(phone, '10:10:00', 1, '30 × 12');
		await log(laptop, '10:10:05', 1, '20 × 8');
		await sync();
		await expectBoth(['20 × 8', '–', '–']);
		await clear(phone, '10:20:00', 1);
		await sync();
		await expectBoth(['–', '–', '–']);
	});

	it('a Set beyond the plan of the later Swap shows, clears and counts as done', async () => {
		const { world, laptop, sync } = await fewerSetsLater(order);
		for (const device of both(world))
			expect(await texts(device, DIPS)).toEqual(['25 × 8', '–', '20 × 9']);
		await clear(laptop, '10:20:00', 3, DIPS);
		await sync();
		for (const device of both(world)) expect(await texts(device, DIPS)).toEqual(['25 × 8', '–']);
		expect(await laptop.undo()).toEqual({ ok: true });
		await log(laptop, '10:22:00', 3, '30 × 5', DIPS);
		await mustFinish(laptop);
		await sync();
		for (const device of both(world)) {
			const { results = [] } = await openCycleDay(device, 1);
			expect(results[0].boxes.map((box) => box.text)).toEqual(['25 × 8', '–', '30 × 5']);
		}
	});

	it('a swapped-out Exercise keeps a Set beyond the plan of the later Swap', async () => {
		const { world, laptop, sync } = await fewerSetsLater(order);
		laptop.time = at('10:20:00');
		await mustSwap(laptop as SwapWorld, DIPS, 'Push-Up');
		await mustFinish(laptop);
		await sync();
		for (const device of both(world)) {
			const [pushUp] = (await openCycleDay(device, 1)).results ?? [];
			const dips = pushUp.swappedOut.find(({ exercise }) => exercise === DIPS);
			expect(dips?.boxes.map((box) => box.text)).toEqual(['25 × 8', '20 × 9']);
		}
	});
});

async function oneChangeAtATime(ids: Map<string, string>) {
	const { ownerFetch } = await sharedSyncWorld();
	let slow = false;
	const device = await openDevice(ids, async (input, init) => {
		const response = await ownerFetch(input, init);
		if (!slow || !response.ok) return response;
		const answer = (await response.json()) as SyncResponse;
		const changes = answer.changes.slice(0, 1);
		const nextSeq = changes[0]?.seq ?? answer.nextSeq;
		return Response.json({ ...answer, changes, nextSeq, more: false });
	});
	await device.store.sync();
	await openLogging(device, 1);
	slow = true;
	const firstBoxes = async () => {
		const shown = [(await texts(device))[0]];
		for (let change = 0; change < 15; change++) {
			await device.store.sync();
			const [text] = await texts(device);
			if (text !== shown.at(-1)) shown.push(text);
		}
		return shown;
	};
	return { device, firstBoxes };
}

it('a sync that stops after each change goes straight from the old Set to the new one', async () => {
	const { phone, sync } = await shared();
	const { firstBoxes } = await oneChangeAtATime(phone.ids);
	await log(phone, '10:10:00', 1, '22.5 × 9');
	await sync();
	expect(await firstBoxes()).toEqual(['20 × 12', '22.5 × 9']);
	await clear(phone, '10:20:00', 1);
	await sync();
	expect(await firstBoxes()).toEqual(['22.5 × 9', '–']);
	expect(await phone.undo()).toEqual({ ok: true });
	await sync();
	expect(await firstBoxes()).toEqual(['–', '22.5 × 9']);
});

it('an Undo that arrives one change at a time shows the later correction, also when the other device logged it first', async () => {
	const { phone, laptop, sync } = await shared();
	await log(laptop, '10:10:05', 1, '25 × 8');
	await log(phone, '10:10:00', 1, '22.5 × 9');
	await sync();
	await clear(phone, '10:20:00', 1);
	await sync();
	const { firstBoxes } = await oneChangeAtATime(phone.ids);
	expect(await phone.undo()).toEqual({ ok: true });
	await sync();
	expect(await firstBoxes()).toEqual(['–', '25 × 8']);
});

it('a corrected Set counts once, and its old numbers show nowhere', async () => {
	const { world, phone, laptop, sync } = await shared();
	await log(phone, '10:10:00', 1, '22.5 × 9');
	await log(laptop, '10:10:05', 1, '25 × 8');
	await sync();
	for (const device of both(world)) expect((await loggingPage(device)).missing).toBe(2);
	await mustSwap(phone as SwapWorld, FLY, 'Dips');
	await mustFinish(phone);
	await sync();
	for (const device of both(world)) {
		const { results = [] } = await openCycleDay(device, 1);
		expect(results[0].swappedOut[0].boxes.map((box) => box.text)).toEqual(['25 × 8']);
		await openLogging(device, 2);
		expect((await boxesOf(device, FLY)).map((box) => box.last)).toEqual([
			'25 × 8',
			undefined,
			undefined
		]);
	}
});

it('an Exercise is in use until its corrected Set is cleared', async () => {
	const { phone } = await shared();
	const logged = () => phone.exercises.hasLoggedSets(catalogueId(FLY));
	await log(phone, '10:10:00', 1, '22.5 × 9');
	expect(await logged()).toBe(true);
	await clear(phone, '10:20:00', 1);
	expect(await logged()).toBe(false);
});

it('two corrections at the same time show the same one on both Devices', async () => {
	const { phone, laptop, sync } = await shared();
	await log(phone, '10:10:00', 1, '22.5 × 9');
	await log(laptop, '10:10:00', 1, '25 × 8');
	await sync();
	const [shown] = await texts(phone);
	expect(['22.5 × 9', '25 × 8']).toContain(shown);
	expect(await texts(laptop)).toEqual([shown, '–', '–']);
});

it('the Cycle Day page keeps the planned Sets of a Lifting Session with a Set beyond them', async () => {
	const { world } = await fewerSetsLater(ORDERS[0]);
	for (const device of both(world)) {
		const { inProgress, exercises } = await openCycleDay(device, 1);
		expect(inProgress).toBe(true);
		expect(exercises.map(({ sets }) => sets)).toEqual([2]);
	}
});

it('a redo after the finish shows none of the Sets that it replaces', async () => {
	const world = {} as TwoDevicesWorld;
	await openOnBoth(world);
	const { phone, laptop } = world.devices;
	await openLogging(phone, 1);
	await log(phone, '11:00:00', 1, '20 × 12');
	await log(phone, '11:01:00', 2, '20 × 11');
	phone.time = at('11:30:00');
	await mustFinish(phone);
	await syncFrom(world, ORDERS[0]);
	laptop.time = at('10:05:00');
	await openRedo(laptop, 1);
	await log(laptop, '10:05:00', 1, '25 × 8');
	await syncFrom(world, ORDERS[0]);
	for (const device of both(world)) {
		const { redoOf } = (await device.training.inProgress.read()) ?? {};
		device.redo = { ...(await cycleDayPlace(device, 1)), redoOf };
		expect(await texts(device)).toEqual(['25 × 8', '–', '–']);
	}
});
