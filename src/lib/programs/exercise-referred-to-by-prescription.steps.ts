import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { archiveProgram, exerciseNamed, programNamed } from '../testing/program-world.js';
import {
	givenDays,
	givenHolding,
	shownIn,
	type PrescriptionWorld as World
} from '../testing/prescription-world.js';
import { PROGRAM } from './programs.js';

Given(
	'the Workout Day {string} holds {string}, and no other Prescription uses {string}',
	async (world: World, day: string, name: string, unused: string) => {
		if (unused !== name) throw new Error(`only ${name} can be the Exercise nothing else uses`);
		await givenDays(world, `Program of ${day}`, [day, `Not ${day}`]);
		await givenHolding(world, day, [name]);
	}
);

Given(
	'the Program {string} with nothing logged, and its {string} holds {string}, which nothing else uses',
	async (world: World, program: string, day: string, name: string) => {
		await givenDays(world, program, [day]);
		await givenHolding(world, day, [name]);
	}
);

Given(
	'the Archived Program {string} holds {string}',
	async (world: World, program: string, name: string) => {
		await givenDays(world, program, [`${program} day`]);
		await givenHolding(world, `${program} day`, [name]);
		await archiveProgram(world, program);
	}
);

Given(
	'the Program {string} with logged data, and {string} holds {string}, which nothing else uses',
	async (world: World, program: string, day: string, name: string) => {
		const id = await givenDays(world, program, [day]);
		world.loggedPrograms.add(id);
		await givenHolding(world, day, [name]);
	}
);

When('the Owner opens {string} in the Exercise library', async (world: World, name: string) => {
	world.shown = await exerciseNamed(world, name);
});

When('a delete of {string} arrives from another Device', async (world: World, name: string) => {
	await world.store.remove(PROGRAM.name, (await programNamed(world, name)).id);
});

Then(
	'{string} holds {string}, marked Archived',
	async (world: World, day: string, name: string) => {
		const held = await shownIn(world, day);
		expect(held).toContainEqual(
			expect.objectContaining({ exercise: name, exerciseArchived: true })
		);
	}
);

Then(
	'{string} shows as Archived, with {string} holding {string}',
	async (world: World, program: string, day: string, name: string) => {
		const shown = await programNamed(world, program);
		expect(shown.archived).toBe(true);
		const days = await world.programs.workoutDays(shown.id);
		expect(days.map((workoutDay) => workoutDay.name)).toEqual([day]);
		const held = await world.programs.prescriptions(days[0].id);
		expect(held.map((prescription) => prescription.exercise)).toEqual([name]);
	}
);
