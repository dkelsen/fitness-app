import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import {
	addWorkoutDay,
	deleteNamed,
	givenProgram,
	givenWorkoutDays,
	keepChangeLog,
	moveWorkoutDay,
	programNamed,
	rotation,
	workoutDayMenuOf,
	type ProgramWorld
} from '../testing/program-world.js';
import { factsLine, type WorkoutDayMenu } from './programs.js';

type World = ProgramWorld & { menus: Map<string, WorkoutDayMenu> };

const quoted = (list: string) => [...list.matchAll(/"([^"]*)"/g)].map(([, name]) => name);

async function runCycle(world: World, name: string) {
	world.cycles.add((await programNamed(world, name)).id);
}

const offered = (world: World, name: string) => {
	const menu = world.menus.get(name);
	if (!menu) throw new Error(`the menu of ${name} was not opened`);
	return menu;
};

const actionsOf = (menu: WorkoutDayMenu) => menu.map(({ action }) => action);

Given(
	/^the Program "([^"]*)" with the Workout Days ((?:"[^"]*"(?:, )?)+)$/,
	async (world: World, name: string, days: string) => {
		await givenWorkoutDays(world, name, quoted(days));
	}
);

Given(
	/^the Program "([^"]*)" with the Workout Days ((?:"[^"]*"(?:, )?)+) and a Cycle running$/,
	async (world: World, name: string, days: string) => {
		await givenWorkoutDays(world, name, quoted(days));
		await runCycle(world, name);
	}
);

Given(
	/^the Program "([^"]*)" with (\d+) Workout Days per week and the Workout Days ((?:"[^"]*"(?:, )?)+)$/,
	async (world: World, name: string, perWeek: string, days: string) => {
		await givenWorkoutDays(world, name, quoted(days), Number(perWeek));
	}
);

Given(
	/^the Program "([^"]*)" with per week (\d+) and the Workout Days ((?:"[^"]*"(?:, )?)+)$/,
	async (world: World, name: string, perWeek: string, days: string) => {
		await givenWorkoutDays(world, name, quoted(days), Number(perWeek));
		await keepChangeLog(world);
	}
);

Given(
	'the Program {string} with per week {int} and a Cycle running',
	async (world: World, name: string, perWeek: number) => {
		await givenProgram(world, name, perWeek);
		await runCycle(world, name);
	}
);

When('the Owner adds the Workout Day {string}', async (world: World, name: string) => {
	await addWorkoutDay(world, name);
});

When('the Owner adds a Workout Day named {string}', async (world: World, name: string) => {
	await addWorkoutDay(world, name);
});

When(
	/^the Owner moves "([^"]*)" (left|right)$/,
	async (world: World, name: string, way: string) => {
		await moveWorkoutDay(world, name, way as 'left' | 'right');
	}
);

When(
	'the Owner opens the menus of {string} and {string}',
	async (world: World, ...names: string[]) => {
		world.menus = new Map();
		for (const name of names) world.menus.set(name, await workoutDayMenuOf(world, name));
	}
);

When('the Owner tries to add the Workout Day {string}', async (world: World, name: string) => {
	await addWorkoutDay(world, name);
});

When('the Owner tries to delete {string}', async (world: World, name: string) => {
	await deleteNamed(world, name);
});

When(
	/^the Owner tries to move "([^"]*)" (left|right)$/,
	async (world: World, name: string, way: string) => {
		await moveWorkoutDay(world, name, way as 'left' | 'right');
	}
);

When('the Owner tries to set per week to {int}', async (world: World, perWeek: number) => {
	const [program] = await world.programs.list();
	world.action = 'edit';
	world.result = await world.programs.edit(program.id, { name: program.name, perWeek });
});

Then(
	/^the Rotation of "([^"]*)" is ((?:"[^"]*"(?:, )?)+)$/,
	async (world: World, name: string, days: string) => {
		expect(await rotation(world, name)).toEqual(quoted(days));
	}
);

Then(
	/^"([^"]*)" offers Move (left|right) but not Move (left|right)$/,
	(world: World, name: string, offers: string, hides: string) => {
		const actions = actionsOf(offered(world, name));
		expect(actions).toContain(`move ${offers}`);
		expect(actions).not.toContain(`move ${hides}`);
	}
);

Then('the change is saved', (world: World) => {
	expect(world.result).toEqual({ ok: true });
});

Then('the change is refused: {string}', (world: World, problem: string) => {
	expect(world.result).toEqual({ ok: false, problem });
});

Then('{string} shows Delete as disabled', async (world: World, name: string) => {
	expect(await workoutDayMenuOf(world, name)).toContainEqual({ action: 'delete', disabled: true });
});

Then(
	/^"(?!Already have it\?")([^"]*)" shows "([^"]*)"$/,
	async (world: World, name: string, facts: string) => {
		expect(factsLine(await programNamed(world, name))).toBe(facts);
	}
);
