import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import {
	boxesOf,
	givenDone,
	givenInProgress,
	givenLoggingPage,
	loggingPage,
	logSet,
	clearAsOlderApp,
	mustLog,
	openLogging,
	inProgress,
	type LoggingWorld as World
} from '../testing/logging-world.js';
import { LOGGED_AS_FIXED } from '../exercises/exercises.js';
import {
	givenRunningCycle,
	givenTrainableProgram,
	openApp,
	openCycleDay,
	prescriptionIn,
	runningCycle
} from '../testing/training-world.js';

const DAY = 24 * 3_600_000;

const typed = (cell: string) => (cell === 'none' ? '' : cell.replaceAll('"', ''));

const FIELDS: Record<string, string> = { Weight: 'weight', Reps: 'count', Seconds: 'count' };

Given(
	'the logging page of Cycle Day {int}, {string}, with nothing logged',
	async (world: World, number: number, name: string) => {
		await givenLoggingPage(world, name, ['Cable Fly']);
		if (world.loggingDay !== number) throw new Error(`${name} is Cycle Day ${world.loggingDay}`);
	}
);

async function givenNothingLogged(world: World, name: string) {
	await givenLoggingPage(world, name, ['Cable Fly']);
}

Given('the logging page of {string} with nothing logged', givenNothingLogged);

Given('the Owner is about to log {string}, with nothing logged', givenNothingLogged);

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

Given(
	'the Lifting Session {string} in progress on Cycle Day {int}',
	async (world: World, name: string, number: number) => {
		await givenInProgress(world, name, number);
	}
);

Given(
	'a running Cycle of "Push Pull Legs" with the Lifting Session {string} in progress',
	async (world: World, name: string) => {
		await givenTrainableProgram(world, 'Upper Lower');
		await givenInProgress(world, name);
	}
);

Given(
	'a running Cycle of {string} with the Lifting Session of Cycle Day {int}, {string}, in progress',
	async (world: World, program: string, number: number, name: string) => {
		if (program !== 'Push Pull Legs') throw new Error('the Lifting Session is of Push Pull Legs');
		await givenInProgress(world, name, number);
	}
);

Given(
	'the Lifting Session {string} in progress with {string} Set {int} at {float} × {float}, and the app was closed',
	async (
		world: World,
		name: string,
		exercise: string,
		number: number,
		weight: number,
		count: number
	) => {
		await givenLoggingPage(world, name, [exercise]);
		await mustLog(world, { exercise, number, weight: String(weight), count: String(count) });
		world.leave();
		world.store.close();
	}
);

Given(
	'the Lifting Session {string} in progress, with {string} planned at {int} Sets of {int}–{int}',
	async (world: World, name: string, exercise: string, sets: number, from: number, to: number) => {
		await givenInProgress(world, name);
		const planned = await prescriptionIn(world, name, exercise);
		if (planned.sets !== sets || planned.from !== from || planned.to !== to)
			throw new Error(`${name} does not plan ${sets} Sets of ${from}–${to} for ${exercise}`);
	}
);

Given(
	'the Lifting Session {string} in progress with only Set {int} of {string} logged',
	async (world: World, name: string, number: number, exercise: string) => {
		await givenLoggingPage(world, name, [exercise]);
		await mustLog(world, { exercise, number });
	}
);

Given(
	'the Lifting Session {string} in progress with Set {int} of {string} at {float} × {float}',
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
	}
);

Given(
	'the only logged Set of {string} is Set {int} of {string}, in the Lifting Session in progress',
	async (world: World, program: string, number: number, exercise: string) => {
		if (program !== 'Push Pull Legs') throw new Error('the logging page is of Push Pull Legs');
		await givenLoggingPage(world, 'Push', [exercise]);
		await mustLog(world, { exercise, number });
	}
);

Given(
	'the Owner logged and cleared the only Set of Cycle Day {int}, {string}, on Monday, and finished Cycle Day {int}, {string}, on Tuesday',
	async (world: World, cleared: number, name: string, done: number, other: string) => {
		await givenRunningCycle(world, 'Push Pull Legs');
		await openLogging(world, cleared);
		const shown = await loggingPage(world);
		if (shown.name !== name) throw new Error(`Cycle Day ${cleared} is ${shown.name}, not ${name}`);
		const [{ exercise }] = shown.exercises;
		await mustLog(world, { exercise, number: 1 });
		await clearAsOlderApp(world, exercise, 1);
		world.time += DAY;
		await givenDone(world, done, other);
	}
);

When(
	'the Owner clears Set {int} of {string}',
	async (world: World, number: number, exercise: string) => {
		await clearAsOlderApp(world, exercise, number);
	}
);

When('the Owner clears it', async (world: World) => {
	const [{ exercise, boxes }] = (await loggingPage(world)).exercises;
	const logged = boxes.find((box) => box.logged);
	if (!logged) throw new Error(`no Set of ${exercise} is logged`);
	await clearAsOlderApp(world, exercise, logged.number);
});

When(
	'the Owner logs Set {int} of {string} on Cycle Day {int} on Wednesday',
	async (world: World, number: number, exercise: string, day: number) => {
		world.time += DAY;
		await openLogging(world, day);
		await logSet(world, { exercise, number });
	}
);

When(
	'the Owner starts Cycle Day {int}, {string}',
	async (world: World, number: number, name: string) => {
		await openLogging(world, number);
		const shown = await loggingPage(world);
		if (shown.name !== name) throw new Error(`Cycle Day ${number} is ${shown.name}, not ${name}`);
		await logSet(world, { exercise: shown.exercises[0].exercise, number: 1 });
	}
);

When('the Owner opens the app and resumes {string}', async (world: World, name: string) => {
	await openApp(world, world.indexedDB);
	const { inProgress } = await runningCycle(world);
	if (inProgress?.name !== name) throw new Error(`there is no ${name} to resume`);
	await openLogging(world, inProgress.day);
});

When(
	'the Owner changes {string} in {string} to {int} Sets of {int}–{int}',
	async (world: World, exercise: string, day: string, sets: number, from: number, to: number) => {
		const { id } = await prescriptionIn(world, day, exercise);
		const edited = await world.programs.editPrescription(id, { sets, from, to });
		if (!edited.ok) throw new Error(`could not edit ${exercise}: ${edited.problem}`);
	}
);

When(
	'the Owner logs Set {int} of {string} at {float} × {float}',
	async (world: World, number: number, exercise: string, weight: number, count: number) => {
		await mustLog(world, { exercise, number, weight: String(weight), count: String(count) });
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
		await mustLog(world, { exercise, number });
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

Then(
	'after Undo the Lifting Session {string} is in progress with {string}',
	async (world: World, name: string, text: string) => {
		await world.undo();
		expect(await inProgress(world)).toEqual([name]);
		const boxes = (await boxesOf(world)).filter((box) => box.logged);
		expect(boxes.map((box) => box.text)).toEqual([text]);
	}
);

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

async function changeLoggedAs(world: World, name: string) {
	const exercise = (await world.exercises.list()).find((one) => one.name === name);
	if (!exercise) throw new Error(`no Exercise is shown as ${name}`);
	const { primaryMuscle, secondaryMuscles, timed } = exercise;
	const changed = { name, primaryMuscle, secondaryMuscles, timed: !timed };
	return world.exercises.edit(exercise.id, changed);
}

Then("{string} can't change its Logged as", async (world: World, name: string) => {
	expect(await changeLoggedAs(world, name)).toEqual({ ok: false, problem: LOGGED_AS_FIXED });
});

Then('{string} can change its Logged as', async (world: World, name: string) => {
	expect(await changeLoggedAs(world, name)).toMatchObject({ ok: true });
});

Then(
	/^the (?:start|end|archive) is refused because "([^"]*)" is in progress$/,
	(world: World, name: string) => {
		expect(world.result).toMatchObject({ ok: false, inProgress: { name } });
	}
);

Then(
	'the box of Set {int} of {string} shows {string}',
	async (world: World, number: number, exercise: string, text: string) => {
		expect((await boxesOf(world, exercise))[number - 1].text).toBe(text);
	}
);

Then('the Owner can resume it but not skip it', (world: World) => {
	const { inProgress, canSkip } = world.cycleDay;
	expect({ inProgress, canSkip }).toEqual({ inProgress: true, canSkip: false });
});

Then(
	'the Lifting Session still shows {int} Set boxes and {string} for {string}',
	async (world: World, count: number, range: string, exercise: string) => {
		const shown = (await loggingPage(world)).exercises.find((one) => one.exercise === exercise);
		expect(shown?.boxes).toHaveLength(count);
		expect(shown?.range).toBe(range);
	}
);

Then(
	'the next Cycle Day with {string} shows {int} Set boxes and {string}',
	async (world: World, name: string, count: number, range: string) => {
		const { weeks } = await runningCycle(world);
		const later = weeks[0].find((one) => one.name === name && one.day > world.loggingDay);
		if (!later) throw new Error(`Cycle Week 1 has no later ${name}`);
		await openLogging(world, later.day);
		const [shown] = (await loggingPage(world)).exercises;
		expect(shown.boxes).toHaveLength(count);
		expect(shown.range).toBe(range);
	}
);
