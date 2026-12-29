import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { catalogueId } from '#lib/testing/exercise-catalogue.js';
import { at, closeSyncWorld, sharedSyncWorld } from '#lib/testing/exercise-world.js';
import {
	asLastTime,
	planIn,
	shownAsLastTime,
	type LastTimeWorld
} from '#lib/testing/last-time-world.js';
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
import {
	cycleDayPlace,
	givenSkipped,
	holds,
	openCycleDay,
	prescriptionIn
} from '#lib/testing/training-world.js';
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
const FIRST = { day: 1, weight: 20, count: 12 };
const ORDERS = [['phone', 'laptop'] as const, ['laptop', 'phone'] as const];

async function syncFrom(world: TwoDevicesWorld, [first, second]: readonly [string, string]) {
	for (const on of [first, second, first]) await world.devices[on].store.sync();
}

async function log(device: LastTimeWorld, time: string, number: number, text: string) {
	device.time = at(time);
	const [weight, count] = text.split(' × ');
	await mustLog(device, { exercise: FLY, number, weight, count });
}

async function clear(device: LastTimeWorld, time: string, number: number) {
	device.time = at(time);
	await mustClear(device, FLY, number);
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
	const world = {} as TwoDevicesWorld;
	await openOnBoth(world);
	const { phone, laptop } = world.devices;
	await openLogging(phone, 1);
	await log(phone, '10:00:00', 3, '20 × 9');
	await planIn(laptop, 'Push', FLY, { sets: 2 });
	await openLogging(laptop, 1);
	await log(laptop, '10:00:05', 1, '25 × 8');
	const sync = () => syncFrom(world, order);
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

	it('a Set of an emptied Lifting Session shows in the next one of that Cycle Day', async () => {
		const { phone, laptop, sync, expectBoth } = await shared(order);
		await clear(phone, '10:10:00', 1);
		await log(phone, '10:10:05', 1, '25 × 8');
		await log(laptop, '10:10:10', 3, '20 × 10');
		await sync();
		await expectBoth(['25 × 8', '–', '20 × 10']);
	});

	it('a Set beyond the plan of the later Lifting Session shows, clears and counts as done', async () => {
		const { world, laptop, sync } = await fewerSetsLater(order);
		for (const device of both(world))
			expect(await texts(device)).toEqual(['25 × 8', '–', '20 × 9']);
		await clear(laptop, '10:20:00', 3);
		await sync();
		for (const device of both(world)) expect((await texts(device))[2] ?? '–').toBe('–');
		expect(await laptop.undo()).toEqual({ ok: true });
		await log(laptop, '10:22:00', 3, '30 × 5');
		await mustFinish(laptop);
		await sync();
		for (const device of both(world)) {
			const { results = [] } = await openCycleDay(device, 1);
			expect(results[0].boxes.map((box) => box.text)).toEqual(['25 × 8', '–', '30 × 5']);
		}
	});

	it('a swapped-out Exercise keeps a Set beyond the plan of the later Lifting Session', async () => {
		const { world, laptop, sync } = await fewerSetsLater(order);
		laptop.time = at('10:20:00');
		await mustSwap(laptop as SwapWorld, FLY, 'Dips');
		await mustFinish(laptop);
		await sync();
		for (const device of both(world)) {
			const [dips] = (await openCycleDay(device, 1)).results ?? [];
			expect(dips.swappedOut[0].boxes.map((box) => box.text)).toEqual(['25 × 8', '20 × 9']);
		}
	});

	it('an Undo before the sync keeps the Sets of the next Lifting Session in sight', async () => {
		const { phone, laptop, sync, expectBoth } = await shared(order);
		await clear(phone, '10:10:00', 1);
		await sync();
		await log(laptop, '10:10:05', 2, '25 × 8');
		phone.time = at('10:10:10');
		expect(await phone.undo()).toEqual({ ok: true });
		await sync();
		await expectBoth(['20 × 12', '25 × 8', '–']);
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

async function note(device: LastTimeWorld, time: string, text: string) {
	device.time = at(time);
	const place = await cycleDayPlace(device, 1);
	const saved = await device.training.saveSessionNote(place, catalogueId(FLY), text);
	expect(saved).toEqual({ ok: true });
}

async function notesOf(device: LastTimeWorld, day: number) {
	await openLogging(device, day);
	const { exercises } = await loggingPage(device);
	const fly = exercises.find(({ exercise }) => exercise === FLY);
	return [fly?.sessionNote, fly?.lastNote];
}

async function twoStarts(order = ORDERS[0] as readonly [string, string]) {
	const world = {} as TwoDevicesWorld;
	await logsOffline(world, 'phone', '10:00:00', FIRST);
	const { phone, laptop } = world.devices;
	await log(phone, '10:01:00', 2, '20 × 11');
	await openLogging(laptop, 1);
	await log(laptop, '10:00:30', 1, '25 × 8');
	const sync = () => syncFrom(world, order);
	return { world, phone, laptop, sync };
}

describe('two Lifting Sessions of one Cycle Day that ran at the same time', () => {
	it('show as one: corrected, cleared and counted together', async () => {
		const { world, phone, laptop, sync } = await twoStarts();
		await sync();
		for (const device of both(world)) {
			expect(await texts(device)).toEqual(['25 × 8', '20 × 11', '–']);
			expect((await loggingPage(device)).missing).toBe(1);
		}
		await log(phone, '10:10:00', 2, '30 × 5');
		await sync();
		expect(await texts(laptop)).toEqual(['25 × 8', '30 × 5', '–']);
		await clear(laptop, '10:20:00', 2);
		await sync();
		for (const device of both(world)) expect(await texts(device)).toEqual(['25 × 8', '–', '–']);
	});

	it('show no old Set while a clear of a Set of both arrives one change at a time', async () => {
		const { phone, laptop, sync } = await twoStarts();
		await sync();
		await log(laptop, '10:05:00', 1, '30 × 5');
		await sync();
		const { firstBoxes } = await oneChangeAtATime(phone.ids);
		await clear(laptop, '10:10:00', 1);
		await sync();
		expect(await firstBoxes()).toEqual(['30 × 5', '–']);
		expect(await laptop.undo()).toEqual({ ok: true });
		await sync();
		expect(await firstBoxes()).toEqual(['–', '30 × 5']);
	});

	it('are not each other’s last time', async () => {
		const { world, phone, laptop, sync } = await twoStarts();
		const lastOf = async (device: LastTimeWorld) =>
			(await boxesOf(device, FLY)).map((box) => box.last);
		await sync();
		for (const device of both(world))
			expect(await lastOf(device)).toEqual([undefined, undefined, undefined]);
		laptop.time = at('10:30:00');
		await mustFinish(laptop);
		await sync();
		await openLogging(phone, 2);
		expect(await lastOf(phone)).toEqual(['25 × 8', '20 × 11', undefined]);
	});

	it('show as one when done, and as last time', async () => {
		const { world, laptop, sync } = await twoStarts();
		await sync();
		laptop.time = at('10:30:00');
		await mustFinish(laptop);
		await sync();
		for (const device of both(world)) {
			const { state, results = [] } = await openCycleDay(device, 1);
			expect(state).toBe('done');
			expect(results[0].boxes.map((box) => box.text)).toEqual(['25 × 8', '20 × 11', '–']);
			await openLogging(device, 2);
			expect((await shownAsLastTime(device)).slice(0, 2)).toEqual([
				asLastTime('25 × 8'),
				asLastTime('20 × 11')
			]);
		}
	});

	it('show as one when the earlier one was finished after the later one started', async () => {
		const { world, phone, sync } = await twoStarts();
		phone.time = at('10:02:00');
		await mustFinish(phone);
		await sync();
		for (const device of both(world))
			expect(await texts(device)).toEqual(['25 × 8', '20 × 11', '–']);
	});

	it('show the Sets of an Exercise that the later one does not plan', async () => {
		const world = {} as TwoDevicesWorld;
		await logsOffline(world, 'phone', '10:00:00', FIRST);
		const { laptop } = world.devices;
		const { id } = await prescriptionIn(laptop, 'Push', FLY);
		await holds(laptop, 'Push', ['Dips']);
		await laptop.programs.removePrescription(id);
		await openLogging(laptop, 1);
		laptop.time = at('10:00:05');
		await mustLog(laptop, { exercise: 'Dips', number: 1, weight: '10', count: '9' });
		await syncFrom(world, ORDERS[0]);
		for (const device of both(world)) {
			expect(await texts(device, 'Dips')).toEqual(['10 × 9', '–', '–']);
			expect(await texts(device)).toEqual(['20 × 12', '–', '–']);
		}
		await mustSwap(laptop as SwapWorld, FLY, 'Push-Up');
		expect(await texts(laptop, 'Push-Up')).toEqual(['–', '–', '–']);
	});

	it('list the Sets of an Exercise that only the earlier one swapped out', async () => {
		const { world, phone, laptop, sync } = await twoStarts();
		await mustSwap(phone as SwapWorld, FLY, 'Dips');
		await mustLog(phone, { exercise: 'Dips', number: 1, weight: '10', count: '9' });
		await sync();
		laptop.time = at('10:30:00');
		await mustFinish(laptop);
		await sync();
		for (const device of both(world)) {
			const [fly] = (await openCycleDay(device, 1)).results ?? [];
			expect(fly.exercise).toBe(FLY);
			expect(fly.swappedOut.map((one) => [one.exercise, one.boxes[0].text])).toEqual([
				['Dips', '10 × 9']
			]);
		}
	});
});

describe.each(ORDERS)('a Session Note when the %s syncs before the %s', (...order) => {
	it.each([
		['earlier', 'phone'],
		['later', 'laptop']
	])('from the %s Lifting Session shows in both, and as last time', async (_, on) => {
		const { world, laptop, sync } = await twoStarts(order);
		await note(world.devices[on], '10:05:00', 'Seat 3');
		await sync();
		for (const device of both(world)) expect(await notesOf(device, 1)).toEqual(['Seat 3', '']);
		laptop.time = at('10:30:00');
		await openLogging(laptop, 1);
		await mustFinish(laptop);
		await sync();
		for (const device of both(world)) expect(await notesOf(device, 2)).toEqual(['', 'Seat 3']);
	});

	it('of a later Lifting Session that lost its only Set stays, also as last time', async () => {
		const { world, laptop, sync } = await twoStarts(order);
		await note(laptop, '10:05:00', 'Seat 3');
		await sync();
		await clear(laptop, '10:10:00', 1);
		await sync();
		for (const device of both(world)) expect(await notesOf(device, 1)).toEqual(['Seat 3', '']);
		laptop.time = at('10:30:00');
		await openLogging(laptop, 1);
		await mustFinish(laptop);
		await sync();
		for (const device of both(world)) expect(await notesOf(device, 2)).toEqual(['', 'Seat 3']);
	});

	it('for an Exercise that only the earlier Lifting Session logged shows as last time', async () => {
		const world = {} as TwoDevicesWorld;
		await openOnBoth(world);
		const { phone, laptop } = world.devices;
		await holds(phone, 'Push', ['Dips']);
		const sync = () => syncFrom(world, order);
		await sync();
		await openLogging(phone, 1);
		await log(phone, '10:00:00', 1, '20 × 12');
		await openLogging(laptop, 1);
		laptop.time = at('10:00:05');
		await mustLog(laptop, { exercise: 'Dips', number: 1, weight: '10', count: '9' });
		await note(laptop, '10:05:00', 'Seat 3');
		await mustFinish(laptop);
		await sync();
		for (const device of both(world)) expect(await notesOf(device, 2)).toEqual(['', 'Seat 3']);
	});
});

it.each(['finished', 'unfinished'])(
	'Undo of a clear that emptied two redos brings both back, with the earlier one %s',
	async (state) => {
		const world = {} as TwoDevicesWorld;
		await openOnBoth(world, 1);
		const { phone, laptop } = world.devices;
		const sync = () => syncFrom(world, ORDERS[0]);
		await openLogging(phone, 1);
		await log(phone, '09:30:00', 1, '20 × 12');
		await mustFinish(phone);
		for (const day of [2, 3]) await givenSkipped(phone, day);
		await sync();
		for (const device of both(world)) await openRedo(device, 1);
		await log(phone, '10:00:00', 1, '30 × 5');
		await log(laptop, '10:00:05', 1, '35 × 4');
		phone.time = at('10:01:00');
		if (state === 'finished') await mustFinish(phone);
		await sync();
		await givenSkipped(laptop, 4);
		await clear(laptop, '10:10:00', 1);
		expect((await laptop.training.home.read()).finished).toBeDefined();
		expect(await laptop.undo()).toEqual({ ok: true });
		await sync();
		for (const device of both(world)) {
			expect(await device.training.inProgress.read()).toMatchObject({ day: 1 });
			expect((await texts(device))[0]).toBe('35 × 4');
		}
	}
);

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
