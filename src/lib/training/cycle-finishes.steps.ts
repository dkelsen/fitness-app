import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { givenDone, type LoggingWorld } from '../testing/logging-world.js';
import {
	givenRunningCycle,
	givenSkipped,
	openCycleDay,
	runningCycle
} from '../testing/training-world.js';

type World = LoggingWorld & { lastDay: number; ranBeforeUndo: boolean };

Given(
	'a running Cycle of {string} with {int} Cycle Week, where Cycle Days {int} to {int} are done',
	async (world: World, name: string, weeks: number, first: number, last: number) => {
		await givenRunningCycle(world, name, weeks);
		const cycle = await runningCycle(world);
		for (const day of cycle.weeks[0].slice(first - 1, last))
			await givenDone(world, day.day, day.name);
	}
);

Given(
	'a Cycle of {string} that finished because the Owner just skipped its last Cycle Day',
	async (world: World, name: string) => {
		await givenRunningCycle(world, name, 1);
		const [days] = (await runningCycle(world)).weeks;
		for (const { day } of days) await givenSkipped(world, day);
		world.lastDay = days.length;
		world.ranBeforeUndo = (await world.training.home.read()).cycle !== undefined;
	}
);

When(
	'the Owner finishes the Lifting Session of Cycle Day {int}',
	async (world: World, day: number) => {
		await givenDone(world, day, (await openCycleDay(world, day)).name);
	}
);

Then('Home shows "Cycle finished" with {string}', async (world: World, program: string) => {
	expect(await world.training.home.read()).toMatchObject({
		cycle: undefined,
		finished: { program }
	});
});

Then('the Cycle is recorded as finished, not as ended early', async (world: World) => {
	expect((await world.training.home.read()).finished).toBeDefined();
	expect(await world.training.endedEarly.read()).toEqual([]);
});

Then(
	'the Cycle of {string} runs again, with that Cycle Day next',
	async (world: World, program: string) => {
		expect(world.ranBeforeUndo).toBe(false);
		const cycle = await runningCycle(world);
		expect(cycle.program).toBe(program);
		const next = cycle.weeks.flat().filter((day) => day.state === 'next');
		expect(next.map(({ week, day }) => ({ week, day }))).toEqual([{ week: 1, day: world.lastDay }]);
	}
);
