import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { deviceExercises, devicePrograms } from '#lib/device-store.js';
import {
	exerciseId,
	givenDayHolding,
	openProgramPage,
	rowOf,
	type ProgramScreen
} from '../testing/program-screen.js';

interface World extends ProgramScreen {
	exercise: string;
	days: string[];
	rowOnDay: Map<string, string>;
}

const dialog = (world: World) =>
	world.screen.getByRole('dialog', { name: world.exercise, exact: true });
const noteField = (world: World) =>
	dialog(world).getByRole('textbox', { name: 'Exercise Note', exact: true });

async function givenExerciseOn(world: World, name: string, day: string) {
	world.exercise = name;
	world.days = [day];
	await givenDayHolding(world, day, [name]);
}

async function giveNote(name: string, note: string) {
	const saved = await (await deviceExercises()).saveNote(await exerciseId(name), note);
	if (!saved.ok) throw new Error(`could not save the Exercise Note: ${saved.problem}`);
}

async function noteOnDevice(name: string) {
	return (await (await deviceExercises()).find(await exerciseId(name)))?.note;
}

async function openRow(world: World) {
	await openProgramPage(world);
	await rowOf(world, world.exercise)
		.getByRole('button', { name: world.exercise, exact: false })
		.first()
		.click();
}

Given(
	'{string} is on the Workout Day {string} and has no Exercise Note',
	async (world: World, name: string, day: string) => {
		await givenExerciseOn(world, name, day);
		const note = await noteOnDevice(name);
		if (note) throw new Error(`${name} has the Exercise Note ${note}`);
	}
);

Given(
	'{string} is on the Workout Day {string} and has the Exercise Note {string}',
	async (world: World, name: string, day: string, note: string) => {
		await givenExerciseOn(world, name, day);
		await giveNote(name, note);
	}
);

Given(
	'{string} is on the Workout Days {string} and {string} and has the Exercise Note {string}',
	async (world: World, name: string, first: string, second: string, note: string) => {
		await givenExerciseOn(world, name, first);
		const programs = await devicePrograms();
		const added = await programs.addWorkoutDay(world.programId, second);
		if (!added.ok) throw new Error(`could not add ${second}: ${added.problem}`);
		const day = (await programs.workoutDays(world.programId)).find(({ id }) => id === added.id)!;
		const held = await programs.addPrescriptions(day, [await exerciseId(name)]);
		if (!held.ok) throw new Error(`could not add to ${second}: ${held.problem}`);
		world.days = [first, second];
		await giveNote(name, note);
	}
);

Given(
	'{string} is on the Workout Day {string}, is Archived and has the Exercise Note {string}',
	async (world: World, name: string, day: string, note: string) => {
		await givenExerciseOn(world, name, day);
		await giveNote(name, note);
		const archived = await (await deviceExercises()).archive(await exerciseId(name));
		if (!archived.ok) throw new Error(`could not archive ${name}: ${archived.problem}`);
	}
);

When(
	'the Owner prescribes {int} Sets of it and notes {string}',
	async (world: World, sets: number, note: string) => {
		await openRow(world);
		await dialog(world).getByRole('textbox', { name: 'Sets', exact: true }).fill(String(sets));
		await noteField(world).fill(note);
		await dialog(world).getByRole('button', { name: 'Save', exact: true }).click();
	}
);

When(
	'the Owner changes its Exercise Note to {string} and discards the change',
	async (world: World, note: string) => {
		await openRow(world);
		await noteField(world).fill(note);
		await dialog(world).getByRole('button', { name: 'Close', exact: true }).click();
		await world.screen
			.getByRole('alertdialog', { name: 'Discard changes?' })
			.getByRole('button', { name: 'Discard', exact: true })
			.click();
	}
);

When('the Owner looks at each Workout Day', async (world: World) => {
	await openProgramPage(world);
	world.rowOnDay = new Map();
	for (const day of world.days) {
		await world.screen.getByRole('tab', { name: day, exact: true }).click();
		const row = world.screen
			.getByRole('list', { name: `Exercises in ${day}`, exact: true })
			.getByRole('listitem')
			.filter({ hasText: world.exercise });
		await expect.element(row).toBeVisible();
		world.rowOnDay.set(day, row.element().textContent ?? '');
	}
});

When('the Owner opens its Prescription', openRow);

Then(
	'{string} shows {int} Sets and {string} for it',
	async (world: World, day: string, sets: number, note: string) => {
		expect(day).toBe(world.days[0]);
		await expect.element(dialog(world)).not.toBeInTheDocument();
		const row = rowOf(world, world.exercise);
		await expect.poll(() => row.element().textContent).toContain(`${sets} × `);
		await expect.poll(() => row.element().textContent).toContain(note);
	}
);

Then(
	'the Exercise Note of {string} is {string} everywhere',
	async (_world: World, name: string, note: string) => {
		await expect.poll(() => noteOnDevice(name)).toBe(note);
	}
);

Then(
	'the Exercise Note of {string} is still {string}',
	async (world: World, name: string, note: string) => {
		await expect.element(dialog(world)).not.toBeInTheDocument();
		expect(await noteOnDevice(name)).toBe(note);
	}
);

Then(
	'both show {string} with {string} after its Sets and reps',
	(world: World, name: string, note: string) => {
		expect(world.rowOnDay.size).toBe(2);
		for (const [day, row] of world.rowOnDay) {
			expect(row, day).toContain(name);
			expect(row, day).toContain(`3 × 8–12 · ${note}`);
		}
	}
);

Then("the Owner sees {string} and can't change it", async (world: World, note: string) => {
	await expect.element(dialog(world).getByText(note, { exact: true })).toBeVisible();
	await expect.element(noteField(world)).not.toBeInTheDocument();
});
