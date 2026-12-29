import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { bothSync } from '../testing/exercise-world.js';
import { boxesOf, inProgress, mustFinish } from '../testing/logging-world.js';
import { openCycleDay } from '../testing/training-world.js';
import {
	both,
	logsOffline,
	PULL_SET,
	PUSH_SET,
	type TwoDevicesWorld as World
} from '../testing/two-devices-world.js';

const SETS: Record<string, { day: number; weight: number; count: number }> = {
	Push: { day: 1, ...PUSH_SET },
	Pull: { day: 2, ...PULL_SET }
};

async function logsOn(world: World, on: string, name: string, time: string) {
	await logsOffline(world, on, time, SETS[name]);
	const shown = await inProgress(world.devices[on]);
	if (shown[0] !== name) throw new Error(`the ${on} has ${shown[0]} in progress, not ${name}`);
}

Given(
	'the {device} logs a Set on Cycle Day {int}, {string}, offline at {word}',
	async (world: World, on: string, day: number, name: string, time: string) => {
		if (SETS[name].day !== day) throw new Error(`${name} is not Cycle Day ${day}`);
		await logsOn(world, on, name, time);
	}
);

Given(
	'the {device} logs {string} at {float} × {float} on Cycle Day {int} offline at {word}',
	(
		world: World,
		on: string,
		exercise: string,
		weight: number,
		count: number,
		day: number,
		time: string
	) => logsOffline(world, on, time, { day, weight, count }, exercise)
);

Given(
	"the phone's {string} from {word} counts as finished because the laptop's {string} from {word} is in progress",
	async (world: World, earlier: string, start: string, later: string, laterStart: string) => {
		await logsOn(world, 'phone', earlier, start);
		await logsOn(world, 'laptop', later, laterStart);
		await bothSync(world);
		for (const device of both(world)) {
			const { state } = await openCycleDay(device, SETS[earlier].day);
			const [shown] = await inProgress(device);
			if (state !== 'done' || shown !== later)
				throw new Error(`${earlier} is ${state}, and ${shown} is in progress`);
		}
	}
);

When(
	'both Devices sync, the laptop finishes, and both Devices sync again',
	async (world: World) => {
		await bothSync(world);
		await mustFinish(world.devices.laptop);
		await bothSync(world);
	}
);

When(
	'the {device} finishes {string} and both Devices sync',
	async (world: World, on: string, name: string) => {
		const [shown] = await inProgress(world.devices[on]);
		if (shown !== name) throw new Error(`the ${on} has ${shown} in progress, not ${name}`);
		await mustFinish(world.devices[on]);
		await bothSync(world);
	}
);

Then(
	'both Devices show Cycle Day {int} as done and {string} in progress',
	async (world: World, day: number, name: string) => {
		for (const device of both(world)) {
			expect((await openCycleDay(device, day)).state).toBe('done');
			expect(await inProgress(device)).toEqual([name]);
		}
	}
);

Then('the Set of "Push" counts for last time', async (world: World) => {
	for (const device of both(world)) {
		device.loggingDay = SETS.Pull.day;
		const [box] = await boxesOf(device, 'Cable Fly');
		expect(box.last).toBe(`${PUSH_SET.weight} × ${PUSH_SET.count}`);
	}
});

Then(
	'both Devices show Cycle Day {int} as done with {string}',
	async (world: World, day: number, text: string) => {
		for (const device of both(world)) {
			const { state, results = [] } = await openCycleDay(device, day);
			const logged = results.flatMap(({ boxes }) => boxes).filter((box) => box.logged);
			expect(state).toBe('done');
			expect(logged.map((box) => box.text)).toEqual([text]);
		}
	}
);

Then('no Lifting Session is in progress on either Device', async (world: World) => {
	for (const { training } of both(world)) expect(await training.inProgress.read()).toBeNull();
});
