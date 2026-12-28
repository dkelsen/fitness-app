import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { planOf, PROGRAM } from '../programs/programs.js';
import { workoutDayNamed } from '../testing/program-world.js';
import {
	givenRotation,
	givenRunningCycle,
	givenSkipped,
	givenTrainableProgram,
	holds,
	openCycleDay,
	skipCycleDay,
	trainingOf,
	runningCycle,
	startCycle,
	type TrainingWorld as World
} from '../testing/training-world.js';

type Done = { ok: true } | { ok: false; problem: string };

function mustSucceed(result: Done) {
	if (!result.ok) throw new Error(result.problem);
}

async function givenSkippedDay(world: World, number: number, day: string, exercises: string[]) {
	await givenRotation(world, 'Push Pull Legs');
	await holds(world, day, exercises);
	mustSucceed(await startCycle(world, 'Push Pull Legs', 10));
	await givenSkipped(world, number);
}

async function prescriptionIn(world: World, day: string, exercise: string) {
	const { id } = (await workoutDayNamed(world, day)).day;
	const held = await world.programs.prescriptions(id);
	const found = held.find((prescription) => prescription.exercise === exercise);
	if (!found) throw new Error(`${day} does not hold ${exercise}`);
	return found;
}

const quoted = (list: string) => [...list.matchAll(/"([^"]*)"/g)].map(([, name]) => name);

Given('the Program {string} and no Cycle', async (world: World, name: string) => {
	await givenTrainableProgram(world, name);
});

Given(
	'the Program {string}, where {string} and {string} hold {string} and {string} holds nothing',
	async (world: World, name: string, ...cells: string[]) => {
		const [first, second, exercise, empty] = cells;
		await givenRotation(world, name, [first, second, empty]);
		await holds(world, first, [exercise]);
		await holds(world, second, [exercise]);
	}
);

Given(
	'the Program {string} with {int} Workout Days that hold no Exercises',
	async (world: World, name: string, count: number) => {
		await givenRotation(
			world,
			name,
			Array.from({ length: count }, (_, at) => `Day ${at + 1}`)
		);
	}
);

Given(
	'the Program {string} with {string} in {string}, Archived',
	async (world: World, name: string, exercise: string, day: string) => {
		const id = await givenRotation(world, name, [day]);
		await holds(world, day, [exercise]);
		await world.store.write(PROGRAM.name, id, { archived: true });
	}
);

Given(
	'a running Cycle of {string} with {int} Cycle Weeks',
	async (world: World, name: string, weeks: number) => {
		await givenRunningCycle(world, name, weeks);
	}
);

Given('a running Cycle of {string} in Cycle Week 1', async (world: World, name: string) => {
	await givenRunningCycle(world, name);
});

Given(
	'a running Cycle of {string} in Cycle Week 1, where {string} holds nothing',
	async (world: World, name: string, empty: string) => {
		await givenRunningCycle(world, name);
		mustSucceed(
			await world.programs.removePrescription((await prescriptionIn(world, empty, 'Cable Fly')).id)
		);
	}
);

Given(
	'a running Cycle of {string} where the Owner just skipped Cycle Day {int}',
	async (world: World, name: string, day: number) => {
		await givenRunningCycle(world, name);
		await givenSkipped(world, day);
	}
);

Given(
	'a running Cycle of {string} with one skipped Cycle Day and no Sets',
	async (world: World, name: string) => {
		await givenRunningCycle(world, name);
		await givenSkipped(world, 1);
	}
);

Given(
	'Cycle Day {int}, {string}, is skipped with {string} and {string}',
	async (world: World, number: number, day: string, ...exercises: string[]) => {
		await givenSkippedDay(world, number, day, exercises);
	}
);

Given(
	'Cycle Day {int}, {string}, is skipped with {string}, which is now in no Workout Day and has no logged Sets',
	async (world: World, number: number, day: string, exercise: string) => {
		await givenSkippedDay(world, number, day, [exercise]);
		mustSucceed(
			await world.programs.removePrescription((await prescriptionIn(world, day, exercise)).id)
		);
	}
);

When(
	/^the Owner starts a Cycle of "([^"]*)" with (no|\d+) Cycle Weeks$/,
	async (world: World, name: string, weeks: string) => {
		await startCycle(world, name, weeks === 'no' ? undefined : Number(weeks));
	}
);

When('the Owner opens the Programs that can start a Cycle', async (world: World) => {
	world.startable = await (await trainingOf(world)).startable.read();
});

When('the Owner opens Cycle Week {int} on Home', async (world: World, week: number) => {
	world.cycleDays = (await runningCycle(world)).weeks[week - 1];
});

When(
	'the Owner skips Cycle Day {int}, {string}',
	async (world: World, number: number, name: string) => {
		const { name: shown } = await openCycleDay(world, number);
		if (shown !== name) throw new Error(`Cycle Day ${number} is ${shown}, not ${name}`);
		await skipCycleDay(world, number);
	}
);

When(
	'the Owner opens Cycle Day {int} of Cycle Week {int}',
	async (world: World, number: number, week: number) => {
		world.cycleDay = await openCycleDay(world, number, week);
	}
);

When(
	'the Owner opens Cycle Day {int}, {string}',
	async (world: World, number: number, name: string) => {
		world.cycleDay = await openCycleDay(world, number);
		if (world.cycleDay.name !== name)
			throw new Error(`Cycle Day ${number} is ${world.cycleDay.name}, not ${name}`);
	}
);

When(
	'the Owner deletes {string} from {string} and renames {string} to {string}',
	async (world: World, exercise: string, from: string, day: string, name: string) => {
		const { id } = await prescriptionIn(world, from, exercise);
		mustSucceed(await world.programs.removePrescription(id));
		const renamed = (await workoutDayNamed(world, day)).day.id;
		mustSucceed(await world.programs.renameWorkoutDay(renamed, name));
	}
);

When('the Owner opens Programs', async (world: World) => {
	world.programNames = (await world.programs.list()).map((program) => program.name);
});

Then(
	'Home shows {string} with {int} Cycle Weeks, open on Cycle Week {int}',
	async (world: World, program: string, weeks: number, week: number) => {
		const cycle = await runningCycle(world);
		expect(cycle).toMatchObject({ program, currentWeek: week });
		expect(cycle.weeks).toHaveLength(weeks);
	}
);

Then(
	'the next Cycle Day is Cycle Day {int}, {string}',
	async (world: World, number: number, name: string) => {
		const { weeks, currentWeek } = await runningCycle(world);
		expect(weeks.flat().filter((day) => day.state === 'next')).toEqual([
			expect.objectContaining({ week: currentWeek, day: number, name })
		]);
	}
);

Then('no Cycle runs', async (world: World) => {
	expect((await (await trainingOf(world)).home.read()).cycle).toBeUndefined();
});

Then('{string} is one of them', (world: World, name: string) => {
	expect(world.startable.map((program) => program.name)).toContain(name);
});

Then('{string} is not one of them', (world: World, name: string) => {
	expect(world.startable.map((program) => program.name)).not.toContain(name);
});

Then(/^the Cycle Days are, in this order: (.+)$/, (world: World, days: string) => {
	expect(world.cycleDays.map((day) => day.name)).toEqual(quoted(days));
});

Then(
	/^Cycle Week (\d+) still has the Cycle Days (.+)$/,
	async (world: World, week: string, days: string) => {
		const { weeks } = await runningCycle(world);
		expect(weeks[Number(week) - 1].map((day) => day.name)).toEqual(quoted(days));
	}
);

Then('it shows its plan and offers neither Start nor Skip', (world: World) => {
	const { exercises, canStart, canSkip } = world.cycleDay;
	expect(exercises.map((planned) => `${planned.exercise} ${planOf(planned)}`)).toEqual([
		'Cable Fly 3 × 8–12'
	]);
	expect({ canStart, canSkip }).toEqual({ canStart: false, canSkip: false });
});

Then('it says {string} and offers Skip but not Start', (world: World, text: string) => {
	const { empty, canStart, canSkip } = world.cycleDay;
	expect({ empty, canStart, canSkip }).toEqual({ empty: text, canStart: false, canSkip: true });
});

Then(
	'Cycle Day {int} still shows {string} with {string} and {string}',
	async (world: World, number: number, name: string, ...exercises: string[]) => {
		const shown = await openCycleDay(world, number);
		expect(shown.name).toBe(name);
		expect(shown.exercises.map((planned) => planned.exercise)).toEqual(exercises);
	}
);
