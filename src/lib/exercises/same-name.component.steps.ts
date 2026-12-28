import { Given, Then, When } from 'quickpickle';
import { expect, vi, type Mock } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import ExerciseDialog from './ExerciseDialog.svelte';
import type { Exercise, ExerciseDraft } from './exercises.js';

interface World {
	screen: RenderResult<typeof ExerciseDialog>;
	onsave: Mock<(draft: ExerciseDraft) => Promise<string | undefined>>;
}

const plank = {
	primaryMuscle: 'abs',
	secondaryMuscles: [],
	timed: true,
	archived: false,
	note: ''
} satisfies Partial<Exercise>;

Given(
	'the Owner edits {string}, stored as {string} next to another {string}',
	async (world: World, shown: string, stored: string, other: string) => {
		world.onsave = vi.fn(() => Promise.resolve(undefined));
		world.screen = await render(ExerciseDialog, {
			editing: { ...plank, id: 'second', name: shown, storedName: stored },
			exercises: [{ ...plank, id: 'first', name: other }],
			onsave: world.onsave
		});
	}
);

When('the Owner presses Save', async (world: World) => {
	await world.screen.getByRole('button', { name: 'Save' }).click();
});

Then('the {string} sheet says {string}', async (world: World, sheet: string, text: string) => {
	await expect
		.element(world.screen.getByRole('dialog', { name: sheet }).getByText(text))
		.toBeVisible();
});

Then('nothing is saved', (world: World) => {
	expect(world.onsave).not.toHaveBeenCalled();
});

Then('the Name field has the focus', async (world: World) => {
	await expect.element(world.screen.getByRole('textbox', { name: 'Name' })).toHaveFocus();
});

Given('the Owner adds a new Exercise named {string}', async (world: World, name: string) => {
	world.onsave = vi.fn(() => Promise.resolve(undefined));
	world.screen = await render(ExerciseDialog, {
		draftName: name,
		exercises: [],
		onsave: world.onsave
	});
});

Given(
	'the Owner adds a new Exercise named {string} next to {string}',
	async (world: World, name: string, other: string) => {
		world.onsave = vi.fn(() => Promise.resolve(undefined));
		world.screen = await render(ExerciseDialog, {
			draftName: name,
			exercises: [{ ...plank, id: 'first', name: other }],
			onsave: world.onsave
		});
	}
);

Then(
	'the {string} sheet shows the errors {string} and {string}',
	async (world: World, sheet: string, ...errors: string[]) => {
		await expect
			.element(world.screen.getByRole('dialog', { name: sheet }).getByRole('alert').first())
			.toBeVisible();
		expect(
			world.screen
				.getByRole('dialog', { name: sheet })
				.getByRole('alert')
				.elements()
				.map((alert) => alert.textContent?.trim())
		).toEqual(errors);
	}
);

Then('Save can still be pressed', async (world: World) => {
	await expect.element(world.screen.getByRole('button', { name: 'Save' })).toBeEnabled();
});
