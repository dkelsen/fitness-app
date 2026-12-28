import { Given, Then, When } from 'quickpickle';
import type { Component } from 'svelte';
import { expect, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render, type RenderResult } from 'vitest-browser-svelte';
import { page as router, resetRouter } from '#lib/testing/fake-router.svelte.js';
import ExercisePage from '../../routes/exercises/[id]/+page.svelte';
import ExerciseDialog from './ExerciseDialog.svelte';
import { STARTER_EXERCISES } from './starters.js';
import { heightOf } from '#lib/testing/measure.js';

interface World {
	screen: RenderResult<Component>;
	muscle?: string;
}

const dialog = (world: World, name: string) =>
	world.screen.getByRole('dialog', { name, exact: true });
const edit = (world: World) => world.screen.getByRole('button', { name: 'Edit', exact: true });
const focusIsIn = (world: World, name: string) =>
	dialog(world, name).element().contains(document.activeElement);

Given('the Owner is on the page of {string}', async (world: World, name: string) => {
	const starter = STARTER_EXERCISES.find((exercise) => exercise.fields.name === name)!;
	await resetRouter(`/exercises/${starter.id}`);
	router.params = { id: starter.id };
	world.screen = await render(ExercisePage);
	await expect.element(edit(world)).toBeVisible();
});

When('the Owner presses Edit', async (world: World) => {
	await edit(world).click();
	await expect.element(dialog(world, 'Edit Exercise')).toBeVisible();
});

Then('the focus is in the {string} dialog', (world: World, name: string) => {
	expect(focusIsIn(world, name)).toBe(true);
});

Then(
	'the focus stays in the {string} dialog after each of {int} Tabs and a Shift+Tab',
	async (world: World, name: string, times: number) => {
		for (let i = 0; i < times; i++) {
			await userEvent.keyboard('{Tab}');
			expect(focusIsIn(world, name), `after Tab ${i + 1}`).toBe(true);
		}
		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		expect(focusIsIn(world, name)).toBe(true);
	}
);

Then(
	'after Esc the {string} dialog is closed and Edit has the focus',
	async (world: World, name: string) => {
		await userEvent.keyboard('{Escape}');
		await expect.element(dialog(world, name)).not.toBeInTheDocument();
		await expect.element(edit(world)).toHaveFocus();
	}
);

Given('the Owner changes the Name to {string}', async (world: World, name: string) => {
	await world.screen.getByRole('textbox', { name: /^Name/ }).fill(name);
});

When('the Owner presses Esc in the dialog', () => userEvent.keyboard('{Escape}'));

Then('the {string} dialog opens', async (world: World, name: string) => {
	await expect.element(world.screen.getByRole('alertdialog', { name })).toBeVisible();
});

Given(
	'the Owner adds a new Exercise named {string} next to {string}, whose primary Muscle is {string}',
	async (world: World, name: string, other: string, muscle: string) => {
		world.screen = await render(ExerciseDialog, {
			draftName: name,
			exercises: [
				{
					id: 'other',
					name: other,
					primaryMuscle: muscle.toLowerCase() as 'quads',
					secondaryMuscles: [],
					timed: false,
					archived: false,
					note: ''
				}
			],
			onsave: vi.fn(() => Promise.resolve(undefined))
		});
	}
);

Then(
	'{string} and {string} are at least 48 pixels tall',
	async (world: World, ...labels: string[]) => {
		for (const label of labels) {
			const button = world.screen.getByRole('button', { name: label });
			await expect.element(button).toBeVisible();
			expect(heightOf(button.element()), label).toBeGreaterThanOrEqual(48);
		}
	}
);

Then(
	'the {string} match {string} says {string} and is at least 48 pixels tall',
	async (world: World, region: string, name: string, muscle: string) => {
		const match = world.screen
			.getByRole('region', { name: region })
			.getByRole('button', { name: new RegExp(`^${name}`) });
		await expect.element(match).toBeVisible();
		expect(match.element().textContent).toContain(muscle);
		expect(heightOf(match.element())).toBeGreaterThanOrEqual(48);
	}
);

const labelTexts = (scope: Element) =>
	[...scope.querySelectorAll('.label')].map((label) => label.firstChild?.textContent?.trim());

Then(
	'the {string} dialog shows the labels {string} and {string}',
	(world: World, name: string, ...labels: string[]) => {
		expect(labelTexts(dialog(world, name).element())).toEqual(expect.arrayContaining(labels));
	}
);

Then(
	'the sheet is named {string} and shows the label {string}',
	async (world: World, name: string, label: string) => {
		const sheet = dialog(world, name);
		await expect.element(sheet).toBeVisible();
		expect(labelTexts(sheet.element())).toContain(label);
	}
);

const saves = vi.fn(() => Promise.resolve(undefined));

Given(
	'the Owner adds a new Exercise and picks {string} as its primary Muscle',
	async (world: World, muscle: string) => {
		saves.mockClear();
		world.muscle = muscle;
		world.screen = await render(ExerciseDialog, { exercises: [], onsave: saves });
		await world.screen.getByRole('button', { name: /^Primary Muscle/ }).click();
		await world.screen.getByRole('radio', { name: muscle, exact: true }).click();
		await world.screen.getByRole('button', { name: 'Done', exact: true }).click();
		await expect
			.element(world.screen.getByRole('button', { name: new RegExp(`^Primary Muscle.*${muscle}`) }))
			.toBeVisible();
	}
);

Given('the Owner writes {string} as the Name', async (world: World, name: string) => {
	await world.screen.getByRole('textbox', { name: 'Name' }).click();
	await userEvent.keyboard(name);
});

When('the Owner presses Enter in the Name field', async () => {
	await userEvent.keyboard('{Enter}');
});

Then('the Exercise is not saved', async () => {
	await new Promise((resolve) => setTimeout(resolve, 100));
	expect(saves).not.toHaveBeenCalled();
});

Then('the Name field no longer has the focus', (world: World) => {
	expect(document.activeElement).not.toBe(
		world.screen.getByRole('textbox', { name: 'Name' }).element()
	);
});

When('the Owner presses Save in the dialog', async (world: World) => {
	await world.screen.getByRole('button', { name: 'Save', exact: true }).click();
});

When(
	'{string} joins the Exercise list while the dialog is still on screen',
	async (world: World, name: string) => {
		await world.screen.rerender({
			exercises: [
				{
					id: 'saved',
					name,
					primaryMuscle: world.muscle?.toLowerCase() as 'quads',
					secondaryMuscles: [],
					timed: false,
					archived: false,
					note: ''
				}
			]
		});
		await expect.element(world.screen.getByRole('dialog', { name: 'Add Exercise' })).toBeVisible();
	}
);

Then('the dialog shows no name error and no "Already have it?" match', async (world: World) => {
	await expect.element(world.screen.getByRole('alert')).not.toBeInTheDocument();
	await expect
		.element(world.screen.getByRole('region', { name: 'Already have it?' }))
		.not.toBeInTheDocument();
});

const noteField = (world: World) => world.screen.getByRole('textbox', { name: 'Exercise Note' });

Then('the {string} dialog has no Exercise Note field', async (world: World, name: string) => {
	await expect.element(dialog(world, name)).toBeVisible();
	await expect.element(noteField(world)).not.toBeInTheDocument();
});

async function noteHeight(world: World, lines: number) {
	await noteField(world).fill(Array(lines).fill('Seat 4').join('\n'));
	return heightOf(noteField(world).element());
}

Then(
	'the Exercise Note field is taller with {int} lines than with {int}, and as tall with {int} lines as with {int}',
	async (world: World, limit: number, fewer: number, more: number) => {
		const atLimit = await noteHeight(world, limit);
		expect(atLimit).toBeGreaterThan(await noteHeight(world, fewer));
		expect(await noteHeight(world, more)).toBe(atLimit);
	}
);
