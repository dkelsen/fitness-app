import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import {
	duplicate,
	fillWorkoutDays,
	givenCopy,
	givenPrescriptions,
	shownContent,
	type DuplicateWorld as World
} from '../testing/duplicate-world.js';
import {
	archiveProgram,
	changesWritten,
	givenProgram,
	programNamed,
	programsList,
	rotation
} from '../testing/program-world.js';
import { PRESCRIPTION, PROGRAM, WORKOUT_DAY } from './programs.js';

Given(
	'{string} has the Workout Days {string}, {string}, {string}, with {int} Prescriptions each and one Superset in {string}',
	async (world: World, name: string, ...rest: [string, string, string, number, string]) => {
		const [first, second, third, each, supersetIn] = rest;
		await fillWorkoutDays(world, name, [first, second, third], each, supersetIn);
	}
);

Given(
	'the Program {string} has logged data and is Archived',
	async (world: World, name: string) => {
		await givenProgram(world, name);
		await archiveProgram(world, name);
	}
);

Given('{string} and its copy {string}', async (world: World, name: string, copy: string) => {
	await givenCopy(world, name, copy);
});

Given(
	'the Program {string} with {int} Prescriptions',
	async (world: World, name: string, count: number) => {
		await givenPrescriptions(world, name, count);
	}
);

When('the Owner duplicates {string}', async (world: World, name: string) => {
	await duplicate(world, name);
});

When(
	'the Owner renames {string} in the copy to {string}',
	async (world: World, day: string, name: string) => {
		const { id } = await programNamed(world, world.copy);
		const shown = (await world.programs.workoutDays(id)).find((listed) => listed.name === day);
		if (!shown) throw new Error(`the copy has no Workout Day ${day}`);
		world.action = 'rename';
		world.result = await world.programs.renameWorkoutDay(shown.id, name);
	}
);

Then(
	'{string} has the same Workout Days, Prescriptions, Prescription Notes and labels',
	async (world: World, copy: string) => {
		const original = await shownContent(world, world.original);
		expect(original.flatMap((day) => day.rows).length).toBeGreaterThan(0);
		expect(await shownContent(world, copy)).toEqual(original);
	}
);

Then('{string} is not Archived', async (world: World, name: string) => {
	expect(await programNamed(world, name)).toMatchObject({ archived: false });
});

Then(
	'{string} still has the Workout Day {string}',
	async (world: World, name: string, day: string) => {
		expect(await rotation(world, name)).toContain(day);
	}
);

Then('the Programs list shows only {string}', async (world: World, name: string) => {
	expect(await programsList(world)).toEqual([name]);
});

Then('no Workout Day or Prescription of a copy exists', async (world: World) => {
	world.restoreStorage?.();
	const { id } = await programNamed(world, world.original);
	const days = await world.store.read(WORKOUT_DAY.name);
	const dayIds = days.map((day) => day.id);
	expect(days.filter((day) => day.programId !== id)).toEqual([]);
	expect(
		(await world.store.read(PRESCRIPTION.name)).filter(
			(prescription) => !dayIds.includes(String(prescription.workoutDayId))
		)
	).toEqual([]);
	expect(
		(await changesWritten(world)).filter((change) =>
			[PROGRAM.name, WORKOUT_DAY.name, PRESCRIPTION.name].includes(change.recordType)
		)
	).toEqual([]);
});
