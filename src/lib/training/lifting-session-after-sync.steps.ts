import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { at, bothSync } from '../testing/exercise-world.js';
import { catalogueId } from '../testing/exercise-catalogue.js';
import { givenCycleWith, type LastTimeWorld } from '../testing/last-time-world.js';
import {
	boxesOf,
	inProgress,
	clearAsOlderApp,
	mustFinish,
	mustLog,
	openLogging
} from '../testing/logging-world.js';
import { mustSwap, type SwapWorld } from '../testing/swap-world.js';
import { givenSkipped, openCycleDay } from '../testing/training-world.js';
import {
	both,
	logsOffline,
	openBoth,
	openOnBoth,
	PUSH_SET,
	type TwoDevicesWorld as World
} from '../testing/two-devices-world.js';

const TODAY = 1;
const PLANNED = 'Barbell Bench Press';
const FIRST_SET = `${PUSH_SET.weight} × ${PUSH_SET.count}`;

async function logs(
	world: World,
	on: string,
	number: number,
	[weight, count]: [number, number],
	{ time, exercise = 'Cable Fly' }: { time: string; exercise?: string }
) {
	const device = world.devices[on];
	device.time = at(time);
	await mustLog(device, { exercise, number, weight: String(weight), count: String(count) });
}

async function givenOnBoth(world: World, name: string, exercise: string) {
	await logsOffline(world, 'phone', '09:30:00', { day: TODAY, ...PUSH_SET }, exercise);
	await bothSync(world);
	for (const device of both(world)) {
		await openLogging(device, TODAY);
		const [shown] = await inProgress(device);
		if (shown !== name) throw new Error(`${shown} is in progress, not ${name}`);
	}
}

async function loggedNumbers(device: LastTimeWorld, exercise: string) {
	return (await boxesOf(device, exercise)).filter((box) => box.logged).map((box) => box.number);
}

Given(
	'the Lifting Session {string} is in progress on both Devices with Set 1 of {string} logged',
	givenOnBoth
);

Given(
	'the phone logs Set {int} at {float} × {float} offline, and the laptop logs Set {int} at {float} × {float} offline',
	async (
		world: World,
		phoneSet: number,
		phoneWeight: number,
		phoneCount: number,
		laptopSet: number,
		laptopWeight: number,
		laptopCount: number
	) => {
		await logs(world, 'phone', phoneSet, [phoneWeight, phoneCount], { time: '10:00:00' });
		await logs(world, 'laptop', laptopSet, [laptopWeight, laptopCount], { time: '10:00:05' });
	}
);

Given(
	'the phone logs Set {int} at {float} × {float} offline at {word}, and the laptop logs Set {int} at {float} × {float} offline at {word}',
	async (
		world: World,
		phoneSet: number,
		phoneWeight: number,
		phoneCount: number,
		phoneTime: string,
		laptopSet: number,
		laptopWeight: number,
		laptopCount: number,
		laptopTime: string
	) => {
		await logs(world, 'phone', phoneSet, [phoneWeight, phoneCount], { time: phoneTime });
		await logs(world, 'laptop', laptopSet, [laptopWeight, laptopCount], { time: laptopTime });
	}
);

Given(
	'both Devices logged Set {int} of {string} offline and then synced',
	async (world: World, number: number, exercise: string) => {
		await givenOnBoth(world, 'Push', exercise);
		await logs(world, 'phone', number, [20, 11], { time: '10:00:00', exercise });
		await logs(world, 'laptop', number, [22.5, 9], { time: '10:00:05', exercise });
		await bothSync(world);
	}
);

Given(
	'both Devices skipped Cycle Day {int} offline, the phone last, and then synced',
	async (world: World, day: number) => {
		await openOnBoth(world);
		const { phone, laptop } = world.devices;
		laptop.time = at('10:00:00');
		await givenSkipped(laptop, day);
		phone.time = at('10:00:05');
		await givenSkipped(phone, day);
		await bothSync(world);
		for (const device of both(world)) {
			const { state } = await openCycleDay(device, day);
			if (state !== 'skipped') throw new Error(`Cycle Day ${day} is ${state}, not skipped`);
		}
	}
);

Given(
	'the {device} finishes Cycle Day {int}, {string}, offline at {word}',
	async (world: World, on: string, day: number, name: string, time: string) => {
		await logsOffline(world, on, time, { day, ...PUSH_SET });
		const [shown] = await inProgress(world.devices[on]);
		if (shown !== name) throw new Error(`${shown} is in progress, not ${name}`);
		await mustFinish(world.devices[on]);
	}
);

Given(
	'the {device} skips Cycle Day {int} offline at {word}',
	async (world: World, on: string, day: number, time: string) => {
		const device = world.devices[on];
		device.time = at(time);
		await givenSkipped(device, day);
	}
);

Given(
	'the {device} logs a Set of {string}, swapped in for today, offline',
	async (world: World, on: string, exercise: string) => {
		await openBoth(world, (phone) => givenCycleWith(phone, [PLANNED]));
		const device = world.devices[on] as SwapWorld;
		await openLogging(device, TODAY);
		await mustSwap(device, PLANNED, exercise);
		await mustLog(device, {
			exercise,
			number: 1,
			weight: String(PUSH_SET.weight),
			count: String(PUSH_SET.count)
		});
	}
);

Given(
	'the {device} deletes {string}, which it knows as unused',
	async (world: World, on: string, name: string) => {
		await openLogging(world.devices[on], TODAY);
		const { exercises } = world.devices[on];
		const found = await exercises.find(catalogueId(name));
		const action = found && exercises.actionFor(found);
		if (action !== 'delete') throw new Error(`the ${on} offers ${action} for ${name}`);
		const removed = await exercises.remove(found!.id);
		if (!removed.ok) throw new Error(`could not delete ${name}: ${removed.problem}`);
	}
);

When(
	'the {device} clears Set {int} and both Devices sync',
	async (world: World, on: string, number: number) => {
		await clearAsOlderApp(world.devices[on], 'Cable Fly', number);
		await bothSync(world);
	}
);

When(
	'the Owner undoes the skip on the {device} and both Devices sync',
	async (world: World, on: string) => {
		const undone = await world.devices[on].undo();
		if (!undone.ok) throw new Error(`could not undo: ${undone.problem}`);
		await bothSync(world);
	}
);

Then(
	'both Devices show Sets {int}, {int} and {int} of {string} as logged',
	async (world: World, first: number, second: number, third: number, exercise: string) => {
		for (const device of both(world))
			expect(await loggedNumbers(device, exercise)).toEqual([first, second, third]);
	}
);

Then(
	'both Devices show Set {int} of {string} once, as {string}',
	async (world: World, number: number, exercise: string, text: string) => {
		for (const device of both(world)) {
			const shown = (await boxesOf(device, exercise)).filter((box) => box.number === number);
			expect(shown.map((box) => [box.logged !== undefined, box.text])).toEqual([[true, text]]);
		}
	}
);

Then(
	'neither Device shows Set {int} of {string} as logged',
	async (world: World, number: number, exercise: string) => {
		for (const device of both(world))
			expect(await loggedNumbers(device, exercise)).not.toContain(number);
	}
);

Then('Cycle Day {int} is next on both Devices', async (world: World, day: number) => {
	for (const device of both(world)) expect((await openCycleDay(device, day)).state).toBe('next');
});

Then('both Devices show Cycle Day {int} as done', async (world: World, day: number) => {
	for (const device of both(world)) expect((await openCycleDay(device, day)).state).toBe('done');
});

Then('both Devices show {string} as Archived', async (world: World, name: string) => {
	for (const { exercises } of both(world))
		expect(await exercises.find(catalogueId(name))).toMatchObject({ name, archived: true });
});

Then("the phone's Set of {string} is still shown", async (world: World, exercise: string) => {
	for (const device of both(world))
		expect((await boxesOf(device, exercise))[0].text).toBe(FIRST_SET);
});
