import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import type { LoggingPage } from './training.js';
import {
	NOTHING_SHOWN,
	setPlace,
	givenDone,
	givenInProgress,
	givenLoggingPage,
	logAll,
	loggingPage,
	mustFinish,
	mustLog,
	type LoggingWorld
} from '../testing/logging-world.js';
import {
	cycleDayPlace,
	givenRunningCycle,
	openCycleDay,
	prescriptionIn,
	runningCycle,
	skipCycleDay
} from '../testing/training-world.js';

type World = LoggingWorld & { logging: LoggingPage };

async function mustPlan(world: World, day: string, exercise: string, sets: number) {
	const planned = await prescriptionIn(world, day, exercise);
	if (planned.sets !== sets) throw new Error(`${day} plans ${planned.sets} Sets of ${exercise}`);
}

async function mustBeOn(world: World, day: number, name: string) {
	const shown = await openCycleDay(world, day);
	if (shown.name !== name) throw new Error(`Cycle Day ${day} is ${shown.name}, not ${name}`);
}

async function boxesIn(world: World, day: number) {
	const { results = [] } = await openCycleDay(world, day);
	return results.map(({ exercise, boxes }) => [exercise, boxes.map((box) => box.text)]);
}

Given(
	'the Lifting Session {string} in progress on Cycle Day {int}, with all its Sets logged',
	async (world: World, name: string, number: number) => {
		await givenInProgress(world, name, number);
		await logAll(world);
	}
);

Given(
	'the Lifting Session {string} in progress with {int} planned Sets of {string} and {int} of {string}, and only Set {int} of {string} logged',
	async (
		world: World,
		name: string,
		sets: number,
		exercise: string,
		otherSets: number,
		other: string,
		number: number,
		logged: string
	) => {
		await givenLoggingPage(world, name, [exercise, other]);
		await mustPlan(world, name, exercise, sets);
		await mustPlan(world, name, other, otherSets);
		await mustLog(world, { exercise: logged, number });
	}
);

Given(
	'the Lifting Session {string} in progress with {int} planned Sets of {string}, and only Set {int} logged at {float} × {float}',
	async (
		world: World,
		name: string,
		sets: number,
		exercise: string,
		number: number,
		weight: number,
		count: number
	) => {
		await givenLoggingPage(world, name, [exercise]);
		await mustPlan(world, name, exercise, sets);
		await mustLog(world, { exercise, number, weight: String(weight), count: String(count) });
	}
);

Given(
	'the finished Lifting Session {string} with Set {int} of {string} at {float} × {float}',
	async (
		world: World,
		name: string,
		number: number,
		exercise: string,
		weight: number,
		count: number
	) => {
		await givenLoggingPage(world, name, [exercise]);
		await mustLog(world, { exercise, number, weight: String(weight), count: String(count) });
		await mustFinish(world);
	}
);

Given(
	'a running Cycle of {string} in Cycle Week {int}, with nothing done',
	async (world: World, name: string, week: number) => {
		await givenRunningCycle(world, name);
		const { currentWeek } = await runningCycle(world);
		if (currentWeek !== week) throw new Error(`the Cycle is in Cycle Week ${currentWeek}`);
	}
);

Given(
	'a running Cycle of {string}, where Cycle Days {int} to {int} of Cycle Week {int} are done',
	async (world: World, name: string, first: number, last: number, week: number) => {
		await givenRunningCycle(world, name);
		const { weeks } = await runningCycle(world);
		for (const { day, name } of weeks[week - 1].slice(first - 1, last))
			await givenDone(world, day, name);
	}
);

Given(
	'a running Cycle of {string}, where Cycle Day {int} of Cycle Week {int}, {string}, is done',
	async (world: World, name: string, day: number, week: number, workoutDay: string) => {
		await givenRunningCycle(world, name);
		const { currentWeek } = await runningCycle(world);
		if (currentWeek !== week) throw new Error(`the Cycle is in Cycle Week ${currentWeek}`);
		await givenDone(world, day, workoutDay);
	}
);

Given(
	'Cycle Day {int}, {string}, is done with {string} and {string}',
	async (world: World, number: number, name: string, ...exercises: string[]) => {
		await givenLoggingPage(world, name, exercises);
		await givenDone(world, number, name);
	}
);

Given(
	'{string} has logged Sets and is in no Workout Day',
	async (world: World, exercise: string) => {
		await givenLoggingPage(world, 'Push', [exercise]);
		await mustLog(world, { exercise, number: 1 });
		await mustFinish(world);
		const { id } = await prescriptionIn(world, 'Push', exercise);
		const removed = await world.programs.removePrescription(id);
		if (!removed.ok) throw new Error(`could not remove ${exercise}: ${removed.problem}`);
	}
);

When('the Owner finishes', async (world: World) => {
	await mustFinish(world);
});

When('the Owner taps Finish', async (world: World) => {
	world.logging = await loggingPage(world);
});

When('the Owner looks for Finish', async (world: World) => {
	world.logging = await loggingPage(world);
});

When(
	'the Owner finishes the Lifting Session of Cycle Day {int}, {string}',
	async (world: World, number: number, name: string) => {
		await givenDone(world, number, name);
	}
);

When(
	'the Owner changes Set {int} of {string} to {float} × {float}',
	async (world: World, number: number, exercise: string, weight: number, count: number) => {
		const place = await cycleDayPlace(world, world.loggingDay);
		const page = await world.training.logging(place).read();
		const { id: prescriptionId, exerciseId } = await prescriptionIn(world, 'Push', exercise);
		const shown = page
			? await setPlace(world, exercise, number)
			: { ...NOTHING_SHOWN, prescriptionId, exerciseId, number };
		const typed = { weight: String(weight), count: String(count) };
		world.result = await world.training.log(place, { ...shown, ...typed });
	}
);

When('the Owner skips Cycle Day {int}', async (world: World, number: number) => {
	await skipCycleDay(world, number);
});

When(
	'the Owner skips Cycle Day {int} of Cycle Week {int}, {string}',
	async (world: World, number: number, week: number, name: string) => {
		const { currentWeek } = await runningCycle(world);
		if (currentWeek !== week) throw new Error(`the Cycle is in Cycle Week ${currentWeek}`);
		await mustBeOn(world, number, name);
		await skipCycleDay(world, number);
	}
);

Then(
	/^Cycle Day (\d+) is (?:still )?(done|skipped)$/,
	async (world: World, number: string, state: string) => {
		expect((await openCycleDay(world, Number(number))).state).toBe(state);
	}
);

Then('{int} Sets are missing', (world: World, count: number) => {
	expect(world.logging.missing).toBe(count);
});

Then(
	'Cycle Day {int} shows {string} with {string}, {string}, {string}',
	async (world: World, number: number, exercise: string, ...texts: string[]) => {
		expect(await boxesIn(world, number)).toEqual([[exercise, texts]]);
	}
);

Then('the logging page offers no Finish', (world: World) => {
	expect(world.logging.inProgress).toBe(false);
});

Then('the change is refused', (world: World) => {
	expect(world.result).toMatchObject({ ok: false });
});

Then('Cycle Day {int} still shows {string}', async (world: World, number: number, text: string) => {
	expect((await boxesIn(world, number)).flatMap(([, texts]) => texts)).toContain(text);
});

Then('Home opens on Cycle Week {int}', async (world: World, week: number) => {
	expect((await runningCycle(world)).currentWeek).toBe(week);
});
