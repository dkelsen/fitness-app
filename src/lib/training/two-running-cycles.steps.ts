import { Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import { bothSync } from '../testing/exercise-world.js';
import { asLastTime, nextDay, shownAsLastTime } from '../testing/last-time-world.js';
import { openLogging } from '../testing/logging-world.js';
import { endedEarlyOf } from '../testing/training-world.js';
import {
	both,
	changesOnServer,
	logsFirstSet,
	startsOffline,
	type TwoDevicesWorld as World
} from '../testing/two-devices-world.js';

Given(
	'the {device} starts a Cycle of {string} offline at {word}',
	async (world: World, on: string, program: string, time: string) => {
		await startsOffline(world, on, program, time);
	}
);

Given(
	'the {device} starts a Cycle of {string} offline at {word} and logs {string} at {float} × {float} in it',
	async (
		world: World,
		on: string,
		program: string,
		time: string,
		exercise: string,
		weight: number,
		count: number
	) => {
		const device = await startsOffline(world, on, program, time);
		await logsFirstSet(device, { day: 1, weight, count }, exercise);
	}
);

Then('both Devices show the running Cycle of {string}', async (world: World, program: string) => {
	for (const { training } of both(world))
		expect((await training.home.read()).cycle?.program).toBe(program);
});

Then(
	'both Devices show the Cycle of {string} as ended early',
	async (world: World, program: string) => {
		for (const device of both(world)) expect(await endedEarlyOf(device, program)).toHaveLength(1);
	}
);

Then('the sync wrote no change', async (world: World) => {
	await bothSync(world);
	expect(await changesOnServer()).toBe(world.changes);
});

Then(
	'last time for {string} is {string} on both Devices',
	async (world: World, exercise: string, text: string) => {
		for (const device of both(world)) {
			await openLogging(device, (await nextDay(device)).day);
			expect((await shownAsLastTime(device, exercise))[0]).toEqual(asLastTime(text));
		}
	}
);
