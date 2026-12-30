import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import {
	NOTHING_SHOWN,
	givenDone,
	mustFinish,
	mustLog,
	openRedo,
	type LoggingWorld
} from '../testing/logging-world.js';
import {
	givenRunningCycle,
	givenSkipped,
	openCycleDay,
	prescriptionIn,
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

Given(
	'a running Cycle with only Cycle Day {int} open, and a redo of Cycle Day {int} in progress',
	async (world: World, open: number, redone: number) => {
		await givenRunningCycle(world, 'Push Pull Legs', 1);
		for (const { day, name } of (await runningCycle(world)).weeks[0])
			if (day !== open) await givenDone(world, day, name);
		await openRedo(world, redone);
		await mustLog(world, { exercise: 'Cable Fly', number: 1 });
	}
);

Given('a finished Cycle of {string}', async (world: World, name: string) => {
	await givenRunningCycle(world, name, 1);
	const [days] = (await runningCycle(world)).weeks;
	for (const { day, name } of days.slice(0, -1)) await givenDone(world, day, name);
	await openRedo(world, 1);
	await givenSkipped(world, days.length);
});

When(
	'the Owner redoes Cycle Day {int} of Cycle Week {int}',
	async (world: World, day: number, week: number) => {
		if (world.redo?.day !== day || world.redo.week !== week)
			throw new Error(`no redo of Cycle Day ${day} of Cycle Week ${week} is open`);
		const { id, exerciseId } = await prescriptionIn(world, 'Push', 'Cable Fly');
		world.result = await world.training.log(world.redo, {
			...NOTHING_SHOWN,
			prescriptionId: id,
			exerciseId,
			number: 1,
			weight: '20',
			count: '12'
		});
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

Then('the Cycle still runs', async (world: World) => {
	expect((await world.training.home.read()).cycle).toBeDefined();
});

Then('it finishes when the Owner finishes the redo', async (world: World) => {
	await mustFinish(world);
	expect(await world.training.home.read()).toMatchObject({
		cycle: undefined,
		finished: { program: 'Push Pull Legs' }
	});
});

Then('the redo is refused because its Cycle is not running', (world: World) => {
	expect(world.result).toEqual({ ok: false, problem: 'This Cycle is not running any more.' });
});
