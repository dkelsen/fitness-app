import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { at, bothSync, closeSyncWorld, sharedSyncWorld } from '#lib/testing/exercise-world.js';
import {
	boxesOf,
	inProgress,
	loggingPage,
	mustClear,
	mustFinish,
	mustLog,
	openLogging,
	openRedo,
	setPlace
} from '#lib/testing/logging-world.js';
import {
	cycleDayPlace,
	endedEarlyOf,
	openCycleDay,
	runningCycle,
	startCycle
} from '#lib/testing/training-world.js';
import {
	both,
	logsFirstSet,
	logsOffline,
	openOnBoth,
	startsOffline,
	type TwoDevicesWorld
} from '#lib/testing/two-devices-world.js';
import { CYCLE, LIFTING_SESSION, PRESCRIPTION_COPY, SET, SKIPPED_CYCLE_DAY } from './records.js';

beforeAll(async () => {
	await sharedSyncWorld();
});

afterAll(closeSyncWorld);

const refusal = (problem: string) => ({ ok: false, problem });
const CLOSED = refusal('This Lifting Session is not in progress any more.');
const LOGGED = refusal('This Set was logged in the meantime. Close this and open the Set again.');
const CHANGED = refusal('This Set was changed in the meantime. Close this and open the Set again.');
const NOT_LOGGED = refusal('This Set is not logged any more. Close this and open the Set again.');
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

it('two Lifting Sessions of one Cycle Day are both kept, and the later one is the redo', async () => {
	const { world, phone, laptop } = await bothOffline({ laptopDay: 1 });
	await mustLog(phone, { exercise: 'Cable Fly', number: 2 });
	const [first] = await phone.store.read(LIFTING_SESSION.name);
	const [second] = await laptop.store.read(LIFTING_SESSION.name);
	await bothSync(world);
	for (const device of both(world)) {
		expect(await device.training.inProgress.read()).toMatchObject({ day: 1, redoOf: first.id });
		const boxes = await boxesOf(device, 'Cable Fly');
		expect(boxes.map(({ logged, last }) => [logged?.weight, last])).toEqual([
			['25', '20 × 12'],
			[undefined, '20 × 12'],
			[undefined, undefined]
		]);
		const kept = await device.store.read(LIFTING_SESSION.name);
		expect(kept.map(({ id }) => id).sort()).toEqual([first.id, second.id].sort());
		expect(await device.store.read(SET.name)).toHaveLength(3);
	}
	await mustFinish(laptop);
	await bothSync(world);
	for (const device of both(world)) {
		const { state, results = [] } = await openCycleDay(device, 1);
		expect(state).toBe('done');
		expect(results[0].boxes.map((box) => box.text)).toEqual(['25 × 8', '–', '–']);
	}
});

describe('a page that still shows the earlier Lifting Session', () => {
	it.each([
		['the same Cycle Day', 1],
		['another Cycle Day', 2]
	])('logs and finishes nothing once a later one goes on at %s', async (_, laptopDay) => {
		const { world, phone, laptop } = await bothOffline({ laptopDay });
		const place = await cycleDayPlace(phone, 1);
		const { sessionId } = await loggingPage(phone);
		const typed = { ...(await setPlace(phone, 'Cable Fly', 2)), weight: '99', count: '9' };
		const shownFirst = await setPlace(phone, 'Cable Fly', 1);
		await bothSync(world);

		expect(await phone.training.log(place, typed)).toEqual(CLOSED);
		expect(await phone.training.clear(place, shownFirst)).toEqual(CLOSED);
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
		const { sessionId } = await loggingPage(phone);
		const typed = { ...(await setPlace(phone, 'Cable Fly', 2)), weight: '30', count: '5' };
		expect(await phone.training.log(place, typed)).toEqual({ ok: true });
		await bothSync(world);
		expect(await textsOf(laptop)).toEqual(['25 × 8', '30 × 5', '–']);
		expect(await phone.training.finish(place, sessionId)).toEqual({ ok: true });
	});
});

describe('a sheet that was opened before a sync changed its box', () => {
	const TYPED = { weight: '99', count: '9' };

	it.each(['open', 'done'])(
		'does not write over the first Set of another Device on a Cycle Day that was %s',
		async (state) => {
			const world = {} as TwoDevicesWorld;
			await openOnBoth(world);
			const { phone, laptop } = world.devices;
			if (state === 'done') {
				await openLogging(phone, 1);
				await mustLog(phone, { exercise: 'Cable Fly', number: 1 });
				await mustFinish(phone);
				await bothSync(world);
			}
			const opens = state === 'done' ? openRedo : openLogging;
			for (const device of both(world)) await opens(device, 1);
			const place = phone.redo ?? (await cycleDayPlace(phone, 1));
			const first = await setPlace(phone, 'Cable Fly', 1);
			const second = await setPlace(phone, 'Cable Fly', 2);
			await mustLog(laptop, { exercise: 'Cable Fly', number: 1, weight: '25', count: '8' });
			await bothSync(world);

			expect(await phone.training.log(place, { ...first, ...TYPED })).toEqual(LOGGED);
			expect(await phone.training.log(place, { ...second, ...TYPED })).toEqual({ ok: true });
			await bothSync(world);
			for (const device of both(world))
				expect(await textsOf(device)).toEqual(['25 × 8', '99 × 9', '–']);
		}
	);

	const shared = async () => {
		const world = {} as TwoDevicesWorld;
		await logsOffline(world, 'phone', '10:00:00', { day: 1, ...PHONE });
		const { phone, laptop } = world.devices;
		await mustLog(phone, { exercise: 'Cable Fly', number: 2 });
		await bothSync(world);
		await openLogging(laptop, 1);
		const place = await cycleDayPlace(phone, 1);
		const shown = (number: number) => setPlace(phone, 'Cable Fly', number);
		return { world, phone, laptop, place, shown };
	};

	it('does not write over a Set of another Device in the same Lifting Session', async () => {
		const { world, phone, laptop, place, shown } = await shared();
		const third = await shown(3);
		await mustLog(laptop, { exercise: 'Cable Fly', number: 3, weight: '25', count: '8' });
		await bothSync(world);
		expect(await phone.training.log(place, { ...third, ...TYPED })).toEqual(LOGGED);
		expect(await textsOf(phone)).toEqual(['20 × 12', '20 × 12', '25 × 8']);

		expect(await phone.training.log(place, { ...(await shown(3)), ...TYPED })).toEqual({
			ok: true
		});
		expect(await textsOf(phone)).toEqual(['20 × 12', '20 × 12', '99 × 9']);
	});

	it.each([
		['corrected', false],
		['cleared and logged again', true]
	])('neither corrects nor clears a Set that was %s', async (_, clearsFirst) => {
		const { world, phone, laptop, place, shown } = await shared();
		const second = await shown(2);
		if (clearsFirst) await mustClear(laptop, 'Cable Fly', 2);
		await mustLog(laptop, { exercise: 'Cable Fly', number: 2, weight: '25', count: '8' });
		await bothSync(world);
		expect(await phone.training.log(place, { ...second, ...TYPED })).toEqual(CHANGED);
		expect(await phone.training.clear(place, second)).toEqual(CHANGED);
		expect(await textsOf(phone)).toEqual(['20 × 12', '25 × 8', '–']);
	});

	it('neither corrects nor clears a Set that a merge gave the weight of one Device and the reps of the other', async () => {
		const { world, phone, laptop } = await shared();
		const place = await cycleDayPlace(laptop, 1);
		const [{ id }] = (await phone.store.read(SET.name)).filter((set) => set.number === 1);
		await phone.store.write(SET.name, id, { weight: 30 });
		await laptop.store.write(SET.name, id, { count: 8 });
		const sheet = await setPlace(laptop, 'Cable Fly', 1);
		await bothSync(world);
		expect(await textsOf(laptop)).toEqual(['30 × 8', '20 × 12', '–']);
		expect(await laptop.training.log(place, { ...sheet, weight: '20', count: '9' })).toEqual(
			CHANGED
		);
		expect(await laptop.training.clear(place, sheet)).toEqual(CHANGED);
		expect(await textsOf(laptop)).toEqual(['30 × 8', '20 × 12', '–']);
	});

	it.each(['corrects', 'clears'])(
		'%s a Set that another Device logged again with the same values',
		async (action) => {
			const { world, phone, laptop, place, shown } = await shared();
			const second = await shown(2);
			laptop.time = at('10:10:00');
			await mustLog(laptop, { exercise: 'Cable Fly', number: 2 });
			await bothSync(world);
			const result =
				action === 'clears'
					? phone.training.clear(place, second)
					: phone.training.log(place, { ...second, ...TYPED });
			expect(await result).toMatchObject({ ok: true });
			expect((await textsOf(phone))[1]).toBe(action === 'clears' ? '–' : '99 × 9');
		}
	);

	it('says that a Set was cleared, and logs from a sheet that shows the empty box', async () => {
		const { world, phone, laptop, place, shown } = await shared();
		const second = await shown(2);
		await mustClear(laptop, 'Cable Fly', 2);
		await bothSync(world);
		expect(await phone.training.log(place, { ...second, ...TYPED })).toEqual(NOT_LOGGED);
		expect(await phone.training.clear(place, second)).toEqual(NOT_LOGGED);
		expect(await textsOf(phone)).toEqual(['20 × 12', '–', '–']);
		expect(await phone.training.log(place, { ...(await shown(2)), ...TYPED })).toEqual({
			ok: true
		});
	});
});

it('a sync leaves each record as the Device that made it wrote it', async () => {
	const { world, phone, laptop } = await bothOffline({});
	const recordsOf = async ({ store }: typeof phone) => {
		const types = [CYCLE, SKIPPED_CYCLE_DAY, LIFTING_SESSION, PRESCRIPTION_COPY, SET];
		const records = (await Promise.all(types.map(({ name }) => store.read(name)))).flat();
		return new Map(records.map((record) => [record.id, record]));
	};
	const written = new Map([...(await recordsOf(phone)), ...(await recordsOf(laptop))]);
	await bothSync(world);
	for (const device of both(world)) expect(await inProgress(device)).toEqual(['Pull']);
	await bothSync(world);
	for (const device of both(world)) expect(await recordsOf(device)).toEqual(written);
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
	await arrives(PRESCRIPTION_COPY);
	expect(await inProgress(phone)).toEqual(['Push']);
	await arrives(LIFTING_SESSION);
	expect(await inProgress(phone)).toEqual(['Pull']);
	expect(await phone.training.finish(place, sessionId)).toEqual(CLOSED);
	expect((await openCycleDay(phone, 1)).results?.[0].boxes[0].text).toBe('20 × 12');
	expect(await phone.store.read(SET.name)).toHaveLength(2);
});

describe('a Set logged offline in the old Cycle after another Device started a new one', () => {
	const newCycleOnLaptop = async () => {
		const world = {} as TwoDevicesWorld;
		const phone = await startsOffline(world, 'phone', 'Push Pull Legs', '10:00:00');
		await bothSync(world);
		const laptop = await startsOffline(world, 'laptop', 'Upper Lower', '10:00:05');
		await logsFirstSet(laptop, { day: 1, ...LAPTOP });
		const phoneLogs = async () => {
			phone.time = at('10:10:00');
			await logsFirstSet(phone, { day: 1, ...PHONE });
			await bothSync(world);
		};
		return { world, phone, laptop, phoneLogs };
	};

	it('leaves the Lifting Session of the new Cycle in progress', async () => {
		const { world, laptop, phoneLogs } = await newCycleOnLaptop();
		const [name] = await inProgress(laptop);
		await phoneLogs();

		expect(await inProgressOnBoth(world)).toEqual([name, name]);
		for (const device of both(world)) {
			expect((await runningCycle(device)).program).toBe('Upper Lower');
			expect(await endedEarlyOf(device, 'Push Pull Legs')).toHaveLength(1);
			expect(await startCycle(device, 'Push Pull Legs', 1)).toMatchObject({
				ok: false,
				inProgress: { name }
			});
		}
		await mustFinish(laptop);
		await bothSync(world);
		expect(await inProgressOnBoth(world)).toEqual([]);
	});

	it('does not stop the Undo of a clear in the new Cycle', async () => {
		const { world, laptop, phoneLogs } = await newCycleOnLaptop();
		const before = await inProgress(laptop);
		await mustClear(laptop, 'Cable Fly', 1);
		await phoneLogs();
		expect(await inProgressOnBoth(world)).toEqual([]);

		expect(await laptop.undo()).toEqual({ ok: true });
		await bothSync(world);
		expect(await inProgressOnBoth(world)).toEqual([...before, ...before]);
	});
});
