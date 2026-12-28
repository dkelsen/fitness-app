import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { PROGRAM } from '../programs/programs.js';
import {
	givenRotation,
	givenRunningCycle,
	givenTrainableProgram,
	holds,
	trainingOf,
	runningCycle,
	startCycle,
	type TrainingWorld as World
} from '../testing/training-world.js';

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
