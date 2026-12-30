import { Given, Then } from 'quickpickle';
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

async function trySave(world: World) {
	await world.screen.getByRole('button', { name: 'Save' }).click();
}
Given('the Owner tried to save the Exercise', trySave);

const sheetOf = (world: World, sheet: string) => world.screen.getByRole('dialog', { name: sheet });

async function expectRefused(world: World, sheet: string, text: string) {
	await expect.element(sheetOf(world, sheet).getByText(text)).toBeVisible();
}

Then('the edit is refused with {string}', (world: World, text: string) =>
	expectRefused(world, 'Edit Exercise', text)
);

Then('the edit warns {string}', (world: World, text: string) =>
	expectRefused(world, 'Edit Exercise', text)
);

Then('the new Exercise is refused with {string}', (world: World, text: string) =>
	expectRefused(world, 'Add Exercise', text)
);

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
	'the new Exercise is refused with both {string} and {string}',
	async (world: World, ...errors: string[]) => {
		const sheet = sheetOf(world, 'Add Exercise');
		await expect.element(sheet.getByRole('alert').first()).toBeVisible();
		expect(
			sheet
				.getByRole('alert')
				.elements()
				.map((alert) => alert.textContent?.trim())
		).toEqual(errors);
	}
);

Then('the Owner can still try to save', async (world: World) => {
	await expect.element(world.screen.getByRole('button', { name: 'Save' })).toBeEnabled();
});

async function expectNoError(world: World, sheet: string) {
	await expect.element(sheetOf(world, sheet)).toBeVisible();
	expect(sheetOf(world, sheet).getByRole('alert').elements()).toEqual([]);
}

Then('the edit shows no error', (world: World) => expectNoError(world, 'Edit Exercise'));
Then('the new Exercise shows no error', (world: World) => expectNoError(world, 'Add Exercise'));
