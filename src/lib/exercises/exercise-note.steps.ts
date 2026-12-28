import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { library, shownAs, type ExerciseWorld } from '../testing/exercise-world.js';

interface World extends ExerciseWorld {
	noted: string;
}

async function addWithNote(world: World, name: string, note: string) {
	const exercises = await library(world);
	const added = await exercises.add({
		name,
		primaryMuscle: 'chest',
		secondaryMuscles: [],
		timed: false
	});
	if (!added.ok) throw new Error(added.problem);
	world.noted = added.id;
	expect(await exercises.saveNote(added.id, note)).toEqual({ ok: true });
}

Given('{string} with the Exercise Note {string}', addWithNote);

Given(
	'the Archived {string} with the Exercise Note {string}',
	async (world: World, name: string, note: string) => {
		await addWithNote(world, name, note);
		world.referred.add(world.noted);
		expect(await world.exercises.archive(world.noted)).toEqual({ ok: true });
	}
);

When('the Owner saves its Exercise Note as {string}', async (world: World, note: string) => {
	world.action = 'edit';
	world.result = await world.exercises.saveNote(world.noted, note);
});

Then('{string} has no Exercise Note', async (world: World, name: string) => {
	expect(world.result).toEqual({ ok: true });
	expect((await shownAs(world, name)).note).toBeUndefined();
});
