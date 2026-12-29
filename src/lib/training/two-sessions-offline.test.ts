import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { at, bothSync, closeSyncWorld, sharedSyncWorld } from '#lib/testing/exercise-world.js';
import {
	boxesOf,
	inProgress,
	loggingPage,
	mustFinish,
	mustLog,
	openLogging,
	openRedo
} from '#lib/testing/logging-world.js';
import { cycleDayPlace, openCycleDay, runningCycle } from '#lib/testing/training-world.js';
import { both, logsOffline, type TwoDevicesWorld } from '#lib/testing/two-devices-world.js';
import { LIFTING_SESSION, PLANNED_EXERCISE, SET } from './records.js';

beforeAll(async () => {
	await sharedSyncWorld();
});

afterAll(closeSyncWorld);

const CLOSED = { ok: false, problem: 'This Lifting Session is not in progress any more.' };
const PHONE = { weight: 20, count: 12 };
const LAPTOP = { weight: 25, count: 8 };

interface Offline {
	laptopDay?: number;
	phoneTime?: string;
	laptopTime?: string;
}

async function bothOffline({
	laptopDay = 2,
	phoneTime = '10:00:00',
	laptopTime = '10:00:05'
}: Offline) {
	const world = {} as TwoDevicesWorld;
	await logsOffline(world, 'phone', phoneTime, { day: 1, ...PHONE });
	await logsOffline(world, 'laptop', laptopTime, { day: laptopDay, ...LAPTOP });
	const { phone, laptop } = world.devices;
	return { world, phone, laptop };
}

const inProgressOnBoth = async (world: TwoDevicesWorld) =>
	(await Promise.all(both(world).map(inProgress))).flat();

const textsOf = async (world: TwoDevicesWorld['devices'][string]) =>
	(await boxesOf(world, 'Cable Fly')).map((box) => box.text);

describe('a page that still shows the earlier Lifting Session', () => {
	it.each([
		['the same Cycle Day', 1],
		['another Cycle Day', 2]
	])('logs and finishes nothing once a later one goes on at %s', async (_, laptopDay) => {
		const { world, phone, laptop } = await bothOffline({ laptopDay });
		const place = await cycleDayPlace(phone, 1);
		const { sessionId, exercises } = await loggingPage(phone);
		const typed = { prescriptionId: exercises[0].id, number: 2, weight: '99', count: '9' };
		await bothSync(world);

		expect(await phone.training.log(place, { ...typed, sessionId })).toEqual(CLOSED);
		expect(await phone.training.finish(place, sessionId)).toEqual(CLOSED);

		await bothSync(world);
		expect(await textsOf(laptop)).toEqual(['25 × 8', '–', '–']);
		expect(await phone.store.read(SET.name)).toHaveLength(2);
		expect(await inProgressOnBoth(world)).toHaveLength(2);
	});

	it('goes on with the later one when it shows that one', async () => {
		const { world, phone, laptop } = await bothOffline({ laptopDay: 1 });
		await bothSync(world);
		const place = await cycleDayPlace(phone, 1);
		const { sessionId, exercises } = await loggingPage(phone);
		const typed = { prescriptionId: exercises[0].id, number: 2, weight: '30', count: '5' };
		expect(await phone.training.log(place, { ...typed, sessionId })).toEqual({ ok: true });
		await bothSync(world);
		expect(await textsOf(laptop)).toEqual(['25 × 8', '30 × 5', '–']);
		expect(await phone.training.finish(place, sessionId)).toEqual({ ok: true });
	});
});

describe('which Lifting Session is the later one', () => {
	it('is the same on both Devices when they started at the same time', async () => {
		const { world } = await bothOffline({ laptopTime: '10:00:00' });
		await bothSync(world);
		const [onPhone, onLaptop] = await inProgressOnBoth(world);
		expect(['Push', 'Pull']).toContain(onPhone);
		expect(onLaptop).toBe(onPhone);
		const open = onPhone === 'Push' ? 2 : 1;
		for (const device of both(world)) expect((await openCycleDay(device, open)).state).toBe('done');
	});

	it('goes by the start time, also when the clock of one Device was ahead', async () => {
		const { world, phone, laptop } = await bothOffline({ phoneTime: '11:00:00' });
		await bothSync(world);
		expect(await inProgressOnBoth(world)).toEqual(['Push', 'Push']);
		await mustFinish(phone);
		await bothSync(world);

		laptop.time = at('10:05:00');
		await openLogging(laptop, 3);
		await mustLog(laptop, { exercise: 'Cable Fly', number: 1 });
		await bothSync(world);
		expect(await inProgressOnBoth(world)).toEqual(['Legs', 'Legs']);
	});
});

it('the last open Cycle Day, done by the earlier one, finishes the Cycle once the later one is finished', async () => {
	const world = {} as TwoDevicesWorld;
	await logsOffline(world, 'phone', '10:00:00', { day: 1, ...PHONE }, undefined, 1);
	const { phone, laptop } = world.devices;
	await mustFinish(phone);
	for (const day of [2, 3]) {
		await openLogging(phone, day);
		await mustLog(phone, { exercise: 'Cable Fly', number: 1 });
		await mustFinish(phone);
	}
	await bothSync(world);

	await logsOffline(world, 'phone', '11:00:00', { day: 4, ...PHONE });
	laptop.time = at('11:00:05');
	await openRedo(laptop, 1);
	await mustLog(laptop, { exercise: 'Cable Fly', number: 1 });
	await bothSync(world);
	for (const device of both(world))
		expect((await runningCycle(device)).weeks.flat().map(({ state }) => state)).toEqual(
			Array(4).fill('done')
		);

	await mustFinish(laptop);
	await bothSync(world);
	for (const { training } of both(world))
		expect(await training.home.read()).toMatchObject({
			cycle: undefined,
			finished: { program: 'Push Pull Legs' }
		});
});

it('the earlier one goes on until the later one has arrived whole', async () => {
	const { phone, laptop } = await bothOffline({});
	const place = await cycleDayPlace(phone, 1);
	const { sessionId } = await loggingPage(phone);
	const arrives = async (type: typeof SET) => {
		const [{ id, ...record }] = await laptop.store.read(type.name);
		const fields = Object.fromEntries(
			Object.entries(record).filter(([field]) => type.fields.includes(field))
		);
		await phone.store.write(type.name, id, fields);
	};
	await arrives(SET);
	expect(await inProgress(phone)).toEqual(['Push']);
	await arrives(PLANNED_EXERCISE);
	expect(await inProgress(phone)).toEqual(['Push']);
	await arrives(LIFTING_SESSION);
	expect(await inProgress(phone)).toEqual(['Pull']);
	expect(await phone.training.finish(place, sessionId)).toEqual(CLOSED);
	expect((await openCycleDay(phone, 1)).results?.[0].boxes[0].text).toBe('20 × 12');
	expect(await phone.store.read(SET.name)).toHaveLength(2);
});
