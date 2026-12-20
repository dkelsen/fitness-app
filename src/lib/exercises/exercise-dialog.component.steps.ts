import { After, Given, Then, When } from 'quickpickle';
import type { Component } from 'svelte';
import { expect, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render, type RenderResult } from 'vitest-browser-svelte';
import { page as router, resetRouter } from '#lib/testing/fake-router.svelte.js';
import ExercisePage from '../../routes/exercises/[id]/+page.svelte';
import ExerciseDialog from './ExerciseDialog.svelte';
import { STARTER_EXERCISES } from './starters.js';

interface World {
	screen: RenderResult<Component>;
	exercisePage?: RenderResult<Component>;
}

After(async (world: World) => {
	if (!world.exercisePage) return;
	await world.exercisePage.unmount();
	await new Promise((resolve) => setTimeout(resolve));
});

const dialog = (world: World, name: string) =>
	world.screen.getByRole('dialog', { name, exact: true });
const edit = (world: World) => world.screen.getByRole('button', { name: 'Edit', exact: true });
const focusIsIn = (world: World, name: string) =>
	dialog(world, name).element().contains(document.activeElement);
const heightOf = (element: Element) => element.getBoundingClientRect().height;

Given('the Owner is on the page of {string}', async (world: World, name: string) => {
	const starter = STARTER_EXERCISES.find((exercise) => exercise.fields.name === name)!;
	await resetRouter(`/exercises/${starter.id}`);
	router.params = { id: starter.id };
	world.screen = await render(ExercisePage);
	world.exercisePage = world.screen;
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
					archived: false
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
