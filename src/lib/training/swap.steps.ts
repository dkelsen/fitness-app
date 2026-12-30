import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { catalogueId } from '../testing/exercise-catalogue.js';
import { asLastTime, logTexts, nextDay, shownAsLastTime } from '../testing/last-time-world.js';
import {
	boxesOf,
	givenDone,
	loggingPage,
	mustFinish,
	mustLog,
	openLogging
} from '../testing/logging-world.js';
import {
	givenPlanOfToday,
	mustSwap,
	mustUpdate,
	swap,
	swapAndUpdate,
	swapOf,
	todayAndProgram,
	type SwapWorld as World
} from '../testing/swap-world.js';
import { cycleDayPlace, openCycleDay, workoutDayPlan } from '../testing/training-world.js';

const NOT_LOGGED = '–';

async function shownIn(world: World, name: string) {
	const found = (await loggingPage(world)).exercises.find(({ exercise }) => exercise === name);
	if (!found) throw new Error(`the logging page does not show ${name}`);
	return found;
}

Given(
	/^the Lifting Session "([^"]*)" in progress, with "([^"]*)" planned at (\d+) × (\d+)–(\d+)$/,
	async (world: World, name: string, exercise: string, ...numbers: string[]) => {
		const [sets, from, to] = numbers.map(Number);
		await givenPlanOfToday(world, [exercise, 'Cable Fly'], { sets, from, to });
		const page = await loggingPage(world);
		if (page.name !== name) throw new Error(`Cycle Day 1 is ${page.name}, not ${name}`);
		await mustLog(world, { exercise: 'Cable Fly', number: 1 });
	}
);

Given(
	"today's {string} was swapped to {string} and logged at {int} × {int}",
	async (world: World, from: string, to: string, weight: number, count: number) => {
		await givenPlanOfToday(world, [from]);
		await mustSwap(world, from, to);
		await logTexts(world, to, [`${weight} × ${count}`]);
	}
);

Given(
	/^today's plan holds "([^"]*)" at (\d+)–(\d+)(?: s)?$/,
	async (world: World, exercise: string, from: string, to: string) => {
		await givenPlanOfToday(world, [exercise], { from: Number(from), to: Number(to) });
	}
);

Given(
	'the Owner swapped {string} to {string} on Cycle Day {int} before the first Set',
	async (world: World, from: string, to: string, day: number) => {
		await givenPlanOfToday(world, [from]);
		if (world.loggingDay !== day) throw new Error(`today is Cycle Day ${world.loggingDay}`);
		await mustSwap(world, from, to);
	}
);

Given(
	/^today's plan holds "([^"]*)" at (\d+) × (\d+)–(\d+), with Sets 1 and 2 logged at (\d+ × \d+)$/,
	async (world: World, exercise: string, ...cells: string[]) => {
		const [sets, from, to] = cells.slice(0, 3).map(Number);
		await givenPlanOfToday(world, [exercise], { sets, from, to });
		await logTexts(world, exercise, [cells[3], cells[3]]);
	}
);

Given(
	/^today "([^"]*)" had (\d+ × \d+) logged and was swapped to "([^"]*)"$/,
	async (world: World, from: string, text: string, to: string) => {
		await givenPlanOfToday(world, [from]);
		await logTexts(world, from, [text]);
		await mustSwap(world, from, to);
	}
);

Given(
	'today only {string} had a Set logged, and it was swapped to {string}',
	async (world: World, from: string, to: string) => {
		await givenPlanOfToday(world, [from]);
		await mustLog(world, { exercise: from, number: 1 });
		await mustSwap(world, from, to);
	}
);

Given(
	'today all {int} Sets of {string} are logged',
	async (world: World, sets: number, exercise: string) => {
		await givenPlanOfToday(world, [exercise]);
		for (let number = 1; number <= sets; number += 1) await mustLog(world, { exercise, number });
	}
);

Given(
	"today's plan holds {string} and {string}",
	async (world: World, first: string, second: string) => {
		await givenPlanOfToday(world, [first, second]);
	}
);

Given("today's plan holds the Archived {string}", async (world: World, exercise: string) => {
	await givenPlanOfToday(world, [exercise]);
	const archived = await world.exercises.archive(catalogueId(exercise));
	if (!archived.ok) throw new Error(`could not archive ${exercise}: ${archived.problem}`);
});

When(
	'the Owner swaps {string} to {string} for this Lifting Session only',
	async (world: World, from: string, to: string) => {
		await swap(world, from, to);
	}
);

When(
	/^the Owner swaps "([^"]*)" to "([^"]*)" for this Lifting Session only, with (\d+) Sets of (\d+)–(\d+)$/,
	async (world: World, exercise: string, other: string, ...numbers: string[]) => {
		const [sets, from, to] = numbers.map(Number);
		await swap(world, exercise, other, { sets, from, to });
	}
);

When('the Owner swaps {string} to {string}', async (world: World, from: string, to: string) => {
	await swap(world, from, to);
});

When('the Owner swaps it to {string}', async (world: World, to: string) => {
	await swap(world, world.swapping, to);
});

When('the Owner leaves and opens Cycle Day {int} again', async (world: World, day: number) => {
	world.leave();
	await openLogging(world, day);
});

async function expectTodays(world: World, exercise: string, range: string, sets: number) {
	const shown = await shownIn(world, exercise);
	expect(shown.range).toBe(range);
	expect(shown.boxes).toHaveLength(sets);
}

Then('the logging page shows {string} at {string} with {int} Set boxes', expectTodays);

Then("today's Lifting Session has {string} at {string} with {int} Sets", expectTodays);

When('the Owner undoes the Swap', async (world: World) => {
	world.result = await world.undo();
});

Then(
	'the logging page shows {string} at {string}',
	async (world: World, exercise: string, range: string) => {
		expect((await shownIn(world, exercise)).range).toBe(range);
	}
);

Then('the logging page shows {string}', async (world: World, exercise: string) => {
	const shown = (await loggingPage(world)).exercises.map((one) => one.exercise);
	expect(shown).toContain(exercise);
});

Then(
	'{string} in the Program still holds {string}',
	async (world: World, day: string, exercise: string) => {
		expect(await workoutDayPlan(world, day)).toContain(exercise);
	}
);

Then(
	/^"([^"]*)" in the Program still holds "([^"]*)" at (\d+ × \d+–\d+)$/,
	async (world: World, day: string, exercise: string, plan: string) => {
		const { program } = await todayAndProgram(world, day);
		expect(program).toContain(`${exercise} ${plan} reps`);
	}
);

Then("today's plan still holds {string}", async (world: World, exercise: string) => {
	expect((await loggingPage(world)).exercises.map((one) => one.exercise)).toContain(exercise);
});

Then(
	'the Cycle Day shows {string} with {string} and no {string}',
	async (world: World, exercise: string, text: string, gone: string) => {
		const { results = [] } = await openCycleDay(world, world.loggingDay);
		const shown = results.find((one) => one.exercise === exercise);
		expect(shown?.boxes.map((box) => box.text)).toContain(text);
		expect(results.map((one) => one.exercise)).not.toContain(gone);
	}
);

Then(
	'{string} shows {int} Set boxes, none logged',
	async (world: World, exercise: string, sets: number) => {
		const boxes = await boxesOf(world, exercise);
		expect(boxes.map(({ logged }) => logged)).toEqual(Array(sets).fill(undefined));
	}
);

Then(
	'after the Lifting Session is finished, last time for {string} is {string}, {string}',
	async (world: World, exercise: string, first: string, second: string) => {
		await mustFinish(world);
		await openLogging(world, (await nextDay(world)).day);
		expect(await shownAsLastTime(world, exercise)).toEqual(
			[first, second, NOT_LOGGED].map(asLastTime)
		);
	}
);

Then('the logging page offers Finish', async (world: World) => {
	expect((await loggingPage(world)).inProgress).toBe(true);
});

Then('the Swap is refused: {string}', (world: World, problem: string) => {
	expect(world.action).toBe('swap');
	expect(world.result).toEqual({ ok: false, problem });
});

Then('{string} offers Swap', async (world: World, exercise: string) => {
	const place = await cycleDayPlace(world, world.loggingDay);
	const swapped = await world.training.swap(place, await swapOf(world, exercise, 'Push-Up'));
	expect(swapped).toEqual({ ok: true });
});

Given(
	'Cycle Day {int}, {string}, is done with {string}, and {string} is in progress on Cycle Day {int}',
	async (
		world: World,
		done: number,
		name: string,
		exercise: string,
		open: string,
		number: number
	) => {
		await givenPlanOfToday(world, [exercise, 'Cable Fly']);
		await givenDone(world, done, name);
		await openLogging(world, number);
		await mustLog(world, { exercise: 'Cable Fly', number: 1 });
		const page = await loggingPage(world);
		if (page.name !== open) throw new Error(`Cycle Day ${number} is ${page.name}, not ${open}`);
	}
);

Given(
	'the Owner just swapped {string} to {string} and updated the Workout Day',
	async (world: World, from: string, to: string) => {
		await givenPlanOfToday(world, [from], { sets: 3, from: 6, to: 8 });
		await mustUpdate(world, from, to, { sets: 4, from: 8, to: 10 });
	}
);

Given(
	'the Owner picked {string} for a Swap that updates the Workout Day',
	async (world: World, to: string) => {
		await givenPlanOfToday(world, ['Barbell Bench Press']);
		world.picked = to;
		world.savePlan = swapAndUpdate;
	}
);

Given(
	'the Owner picked {string} for a Swap for this Lifting Session only',
	async (world: World, to: string) => {
		await givenPlanOfToday(world, ['Barbell Bench Press']);
		world.picked = to;
		world.savePlan = swap;
	}
);

Given(
	/^today "([^"]*)" at (\d+) × (\d+)–(\d+) had (\d+ × \d+) logged and was swapped to "([^"]*)" at (\d+) × (\d+)–(\d+)$/,
	async (world: World, from: string, ...cells: string[]) => {
		const [oldPlan, newPlan] = [cells.slice(0, 3), cells.slice(5)].map((numbers) => {
			const [sets, low, high] = numbers.map(Number);
			return { sets, from: low, to: high };
		});
		await givenPlanOfToday(world, [from], oldPlan);
		await logTexts(world, from, [cells[3]]);
		await mustSwap(world, from, cells[4], newPlan);
	}
);

Given(
	"{string} was swapped out for this Lifting Session only, so it is in {string} but not in today's plan",
	async (world: World, exercise: string, day: string) => {
		await givenPlanOfToday(world, ['Barbell Bench Press', exercise]);
		const { name } = await loggingPage(world);
		if (name !== day) throw new Error(`Cycle Day 1 is ${name}, not ${day}`);
		await mustSwap(world, exercise, 'Push-Up');
	}
);

Given(
	'the Lifting Session {string} in progress with {string}',
	async (world: World, name: string, exercise: string) => {
		await givenPlanOfToday(world, [exercise, 'Cable Fly']);
		const page = await loggingPage(world);
		if (page.name !== name) throw new Error(`Cycle Day 1 is ${page.name}, not ${name}`);
		await mustLog(world, { exercise: 'Cable Fly', number: 1 });
	}
);

When(
	/^the Owner swaps "([^"]*)" to "([^"]*)" and updates the Workout Day with (\d+) Sets of (\d+)–(\d+)$/,
	async (world: World, exercise: string, other: string, ...numbers: string[]) => {
		const [sets, from, to] = numbers.map(Number);
		await swapAndUpdate(world, exercise, other, { sets, from, to });
	}
);

When(
	'the Owner swaps {string} to {string} and updates the Workout Day',
	async (world: World, from: string, to: string) => {
		await swapAndUpdate(world, from, to);
	}
);

When(
	'the Owner swaps it to {string} and updates the Workout Day',
	async (world: World, to: string) => {
		await swapAndUpdate(world, world.swapping, to);
	}
);

When(
	'the Owner saves it with {int} Sets from {int} to {int}',
	async (world: World, sets: number, from: number, to: number) => {
		await world.savePlan(world, world.swapping, world.picked, { sets, from, to });
	}
);

Then(
	/^"([^"]*)" in the Program holds "([^"]*)" at (\d+ × \d+–\d+)$/,
	async (world: World, day: string, exercise: string, plan: string) => {
		const { program } = await todayAndProgram(world, day);
		expect(program).toContain(`${exercise} ${plan} reps`);
	}
);

Then(
	'today and {string} in the Program both hold {string} with its old Sets and range',
	async (world: World, day: string, exercise: string) => {
		const old = [`${exercise} 3 × 6–8 reps`];
		expect(await todayAndProgram(world, day)).toEqual({ today: old, program: old });
	}
);

async function expectBothHold(world: World, day: string, exercise: string) {
	expect((await loggingPage(world)).exercises.map((one) => one.exercise)).toContain(exercise);
	expect(await workoutDayPlan(world, day)).toContain(exercise);
}

Then(
	'today and {string} in the Program still hold {string}',
	async (world: World, day: string, exercise: string) => {
		await expectBothHold(world, day, exercise);
	}
);

Then(
	'today and {string} in the Program both still hold {string}',
	async (world: World, day: string, exercise: string) => {
		world.restoreStorage?.();
		await expectBothHold(world, day, exercise);
	}
);
