import { Given, Then, When } from 'quickpickle';
import { expect, vi, type Mock } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import { page as router } from '../testing/fake-router.svelte.js';
import ExerciseDialog from './ExerciseDialog.svelte';
import type { Exercise, ExerciseDraft } from './exercises.js';

interface World {
	screen: RenderResult<typeof ExerciseDialog>;
	onsave: Mock<(draft: ExerciseDraft) => Promise<string | undefined>>;
}

const chestExercise = (id: string, name: string): Exercise => ({
	id,
	name,
	primaryMuscle: 'chest',
	secondaryMuscles: [],
	timed: false,
	archived: false
});

Given(
	'the Owner edits {string} next to {string}',
	async (world: World, name: string, other: string) => {
		router.state = { sheets: ['exercise-edit'] };
		const editing = chestExercise('edited', name);
		world.onsave = vi.fn(() => Promise.resolve(undefined));
		world.screen = await render(ExerciseDialog, {
			editing,
			exercises: [chestExercise('other', other), editing],
			onsave: world.onsave
		});
	}
);

const nameField = (world: World) => world.screen.getByRole('textbox', { name: 'Name' });

When('the Owner types the name {string}', async (world: World, name: string) => {
	await nameField(world).fill(name);
});

When('the Owner saves the name {string}', async (world: World, name: string) => {
	await nameField(world).fill(name);
	await world.screen.getByRole('button', { name: 'Save' }).click();
});

Then('the {string} sheet shows no error', async (world: World, sheet: string) => {
	await expect.element(world.screen.getByRole('dialog', { name: sheet })).toBeVisible();
	expect(world.screen.getByRole('dialog', { name: sheet }).getByRole('alert').elements()).toEqual(
		[]
	);
});

Then('the edit is saved with the name {string}', async (world: World, name: string) => {
	await vi.waitFor(() => expect(world.onsave).toHaveBeenCalledOnce());
	expect(world.onsave.mock.calls[0][0]).toMatchObject({ name });
});
