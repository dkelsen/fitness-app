import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { library, shownAs, type ExerciseWorld as World } from '../testing/exercise-world.js';
import { draftOf } from './exercises.js';

async function saveNote(world: World, note: string) {
	world.action = 'edit';
	world.result = await world.exercises.edit(world.shown.id, { ...draftOf(world.shown), note });
}

async function addWithNote(world: World, name: string, note: string) {
	const added = await (
		await library(world)
	).add({ name, primaryMuscle: 'chest', secondaryMuscles: [], timed: false });
	expect(added).toMatchObject({ ok: true });
	world.shown = await shownAs(world, name);
	await saveNote(world, note);
	expect(world.result).toEqual({ ok: true });
	world.shown = await shownAs(world, name);
	expect(world.shown.note).toBe(note);
}

Given('{string} with the Exercise Note {string}', addWithNote);

Given(
	'the Archived {string} with the Exercise Note {string}',
	async (world: World, name: string, note: string) => {
		await addWithNote(world, name, note);
		world.referred.add(world.shown.id);
		expect(await world.exercises.archive(world.shown.id)).toEqual({ ok: true });
	}
);

When('the Owner saves its Exercise Note as {string}', saveNote);

Then('{string} has no Exercise Note', async (world: World, name: string) => {
	expect(world.result).toEqual({ ok: true });
	expect((await shownAs(world, name)).note).toBe('');
});
