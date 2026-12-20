import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import { deviceExercises } from '#lib/device-store.js';
import { aliasOf, type AliasWorld } from '../testing/exercise-screens.js';
import '../testing/component-timeouts.js';
import { page as router, resetRouter } from '../testing/fake-router.svelte.js';
import InAppShell from '../testing/InAppShell.svelte';
import ExercisePage from '../../routes/exercises/[id]/+page.svelte';
import type { MuscleKey } from './muscles.js';

interface World extends AliasWorld {
	screen: RenderResult<typeof InAppShell>;
}

const main = (world: World) => world.screen.getByRole('main');
const title = (world: World, name: string) =>
	main(world).getByRole('heading', { level: 1, name: aliasOf(world, name), exact: true });
const editSheet = (world: World) => world.screen.getByRole('dialog', { name: 'Edit Exercise' });
const nameField = (world: World) => editSheet(world).getByRole('textbox', { name: 'Name' });
const muscleList = (world: World) => world.screen.getByRole('dialog', { name: /muscles?$/ });
const discard = (world: World) =>
	world.screen.getByRole('alertdialog', { name: 'Discard changes?' });

async function openExercisePage(world: World, name: string, primaryMuscle: string) {
	await new Promise((resolve) => setTimeout(resolve));
	await resetRouter();
	world.suffix = crypto.randomUUID().slice(0, 8);
	const added = await (
		await deviceExercises()
	).add({
		name: aliasOf(world, name),
		primaryMuscle: primaryMuscle as MuscleKey,
		secondaryMuscles: [],
		timed: false
	});
	if (!added.ok) throw new Error(added.problem);
	router.params = { id: added.id };
	world.screen = await render(InAppShell, { screen: ExercisePage });
	await expect.element(title(world, name)).toBeVisible();
}

async function openEdit(world: World) {
	await main(world).getByRole('button', { name: 'Edit', exact: true }).click();
	await expect.element(editSheet(world)).toBeVisible();
}

async function tapClose(world: World) {
	await editSheet(world).getByRole('button', { name: 'Close', exact: true }).click();
}

Given(
	'the Owner is on the page of {string}, primary Muscle {string}',
	async (world: World, name: string, primaryMuscle: string) => {
		await openExercisePage(world, name, primaryMuscle);
	}
);

Given(
	'the Owner is on the page of {string}, primary Muscle {string}, with the edit sheet open',
	async (world: World, name: string, primaryMuscle: string) => {
		await openExercisePage(world, name, primaryMuscle);
		await openEdit(world);
	}
);

Given('the Owner changed the name to {string}', async (world: World, name: string) => {
	await nameField(world).fill(aliasOf(world, name));
});

Given('the Owner changed the name to {string} and tapped ✕', async (world: World, name: string) => {
	await nameField(world).fill(aliasOf(world, name));
	await tapClose(world);
	await expect.element(discard(world)).toBeVisible();
});

When('the Owner opens the edit sheet', async (world: World) => {
	await openEdit(world);
});

When('the Owner taps ✕ on the edit sheet', async (world: World) => {
	await tapClose(world);
});

When(
	'the Owner edits it to {string}, primary Muscle {string}, secondary Muscles {string} and {string}, Seconds held',
	async (world: World, name: string, primary: string, ...secondary: string[]) => {
		await openEdit(world);
		await nameField(world).fill(aliasOf(world, name));
		await editSheet(world)
			.getByRole('button', { name: /^Primary muscle/ })
			.click();
		await muscleList(world).getByRole('radio', { name: primary, exact: true }).click();
		await expect.element(muscleList(world)).not.toBeInTheDocument();
		await editSheet(world)
			.getByRole('button', { name: /^Secondary muscle/ })
			.click();
		for (const muscle of secondary) {
			await muscleList(world).getByRole('checkbox', { name: muscle, exact: true }).click();
		}
		history.back();
		await expect.element(muscleList(world)).not.toBeInTheDocument();
		await editSheet(world).getByRole('button', { name: 'Seconds held' }).click();
		await editSheet(world).getByRole('button', { name: 'Save' }).click();
	}
);

Then(
	'the page shows {string}, {string}, {string}, {string} and {string}',
	async (world: World, name: string, ...lines: string[]) => {
		await expect.element(title(world, name)).toBeVisible();
		for (const line of lines) {
			await expect.element(main(world).getByText(line, { exact: true })).toBeVisible();
		}
	}
);

Then('the page shows {string}', async (world: World, name: string) => {
	await expect.element(title(world, name)).toBeVisible();
});

Then('nothing asks {string}', async (world: World, headline: string) => {
	await expect
		.element(world.screen.getByRole('alertdialog', { name: headline }))
		.not.toBeInTheDocument();
});

Then('{string} asks', async (world: World, headline: string) => {
	await expect.element(world.screen.getByRole('alertdialog', { name: headline })).toBeVisible();
});

Then('the {string} sheet is open', async (world: World, sheet: string) => {
	await expect.element(world.screen.getByRole('dialog', { name: sheet })).toBeVisible();
});

When('the Owner taps {string}', async (world: World, label: string) => {
	await world.screen.getByRole('button', { name: label, exact: true }).click();
});

Then('the {string} sheet is closed', async (world: World, sheet: string) => {
	await expect.element(world.screen.getByRole('dialog', { name: sheet })).not.toBeInTheDocument();
});
