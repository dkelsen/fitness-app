import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import {
	boxesOf,
	givenLoggingPage,
	loggingPage,
	logSet,
	openLogging,
	inProgress,
	type LoggingWorld as World
} from '../testing/logging-world.js';
import { LOGGED_AS_FIXED } from '../exercises/exercises.js';
import { openCycleDay, prescriptionIn } from '../testing/training-world.js';

const typed = (cell: string) => (cell === 'none' ? '' : cell.replaceAll('"', ''));

const FIELDS: Record<string, string> = { Weight: 'weight', Reps: 'count', Seconds: 'count' };

async function mustLog(world: World, exercise: string, number: number, weight = 20, count = 12) {
	const set = { exercise, number, weight: String(weight), count: String(count) };
	const logged = await logSet(world, set);
	if (!logged.ok) throw new Error(`could not log Set ${number} of ${exercise}: ${logged.problem}`);
}

Given(
	'the logging page of Cycle Day {int}, {string}, with nothing logged',
	async (world: World, number: number, name: string) => {
		await givenLoggingPage(world, name, ['Cable Fly']);
		if (world.loggingDay !== number) throw new Error(`${name} is Cycle Day ${world.loggingDay}`);
	}
);

Given('the logging page of {string} with nothing logged', async (world: World, name: string) => {
	await givenLoggingPage(world, name, ['Cable Fly']);
});

Given(
	'the logging page of {string} with {string}',
	async (world: World, name: string, exercise: string) => {
		await givenLoggingPage(world, name, [exercise]);
	}
);

Given(
	'the logging page of {string} with {int} Sets of {string} and nothing logged',
	async (world: World, name: string, sets: number, exercise: string) => {
		await givenLoggingPage(world, name, [exercise]);
		if ((await prescriptionIn(world, name, exercise)).sets !== sets)
			throw new Error(`${name} does not plan ${sets} Sets of ${exercise}`);
	}
);

Given(
	'the Owner opened Cycle Day {int}, {string}, with {int} Sets of {string}, and left without a Set',
	async (world: World, number: number, name: string, sets: number, exercise: string) => {
		await givenLoggingPage(world, name, [exercise]);
		if (world.loggingDay !== number) throw new Error(`${name} is Cycle Day ${world.loggingDay}`);
		if ((await prescriptionIn(world, name, exercise)).sets !== sets)
			throw new Error(`${name} does not plan ${sets} Sets of ${exercise}`);
		world.leave();
	}
);

Given(
	'the Program {string} with nothing logged, and {string} only in {string}',
	async (world: World, program: string, exercise: string, day: string) => {
		if (program !== 'Push Pull Legs') throw new Error('the logging page is of Push Pull Legs');
		await givenLoggingPage(world, day, [exercise]);
	}
);

When(
	'the Owner logs Set {int} of {string} at {float} × {float}',
	async (world: World, number: number, exercise: string, weight: number, count: number) => {
		await mustLog(world, exercise, number, weight, count);
	}
);

When(
	/^the Owner logs Set (\d+) of "([^"]*)" with weight (\S+) and (\S+)$/,
	async (world: World, number: string, exercise: string, weight: string, count: string) => {
		const set = { exercise, number: Number(number), weight: typed(weight), count: typed(count) };
		await logSet(world, set);
	}
);

When(
	'the Owner logs Set {int} of {string}',
	async (world: World, number: number, exercise: string) => {
		await logSet(world, { exercise, number });
	}
);

When(
	'the Owner logs Set {int} of {string} in {string}',
	async (world: World, number: number, exercise: string, day: string) => {
		const { name } = await openCycleDay(world, world.loggingDay);
		if (name !== day) throw new Error(`the logging page is of ${name}, not ${day}`);
		await mustLog(world, exercise, number);
	}
);

When('the Owner leaves', (world: World) => {
	world.leave();
});

When(
	'the Owner changes {string} in {string} to {int} Sets and opens Cycle Day {int} again',
	async (world: World, exercise: string, day: string, sets: number, number: number) => {
		const { id, from, to } = await prescriptionIn(world, day, exercise);
		const edited = await world.programs.editPrescription(id, { sets, from, to });
		if (!edited.ok) throw new Error(`could not edit ${exercise}: ${edited.problem}`);
		await openLogging(world, number);
	}
);

Then('the Lifting Session {string} is in progress', async (world: World, name: string) => {
	expect(await inProgress(world)).toEqual([name]);
});

Then('no Lifting Session is in progress', async (world: World) => {
	world.restoreStorage?.();
	expect(await inProgress(world)).toEqual([]);
});

Then(
	/^Cycle Day (\d+) offers (Start|Resume)$/,
	async (world: World, number: string, label: string) => {
		const { inProgress, canStart } = await openCycleDay(world, Number(number));
		expect({ inProgress, canStart }).toEqual({
			inProgress: label === 'Resume',
			canStart: label === 'Start'
		});
	}
);

Then('the box of Set {int} shows {string}', async (world: World, number: number, text: string) => {
	expect((await boxesOf(world))[number - 1].text).toBe(text);
});

Then(
	'Set {int} is logged, and Sets {int} and {int} are not',
	async (world: World, logged: number, ...missing: number[]) => {
		const boxes = await boxesOf(world);
		expect(boxes.filter((box) => box.logged).map((box) => box.number)).toEqual([logged]);
		expect(boxes.filter((box) => !box.logged).map((box) => box.number)).toEqual(missing);
	}
);

Then(
	'the Set is refused with {string}: {string}',
	(world: World, field: string, problem: string) => {
		expect(world.result).toEqual({ ok: false, problem, problems: { [FIELDS[field]]: problem } });
	}
);

Then('Set {int} is not logged', async (world: World, number: number) => {
	expect((await boxesOf(world))[number - 1].logged).toBeUndefined();
});

Then(
	'the logging page shows {int} Set boxes for {string}',
	async (world: World, count: number, exercise: string) => {
		const shown = (await loggingPage(world)).exercises.find((one) => one.exercise === exercise);
		expect(shown?.boxes).toHaveLength(count);
	}
);

Then("{string} can't change its Logged as", async (world: World, name: string) => {
	const exercise = (await world.exercises.list()).find((one) => one.name === name);
	if (!exercise) throw new Error(`no Exercise is shown as ${name}`);
	const { primaryMuscle, secondaryMuscles, timed } = exercise;
	const changed = { name, primaryMuscle, secondaryMuscles, timed: !timed };
	expect(await world.exercises.edit(exercise.id, changed)).toEqual({
		ok: false,
		problem: LOGGED_AS_FIXED
	});
});
