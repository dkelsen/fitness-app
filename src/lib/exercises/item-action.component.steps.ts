import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { page } from 'vitest/browser';
import { render, type RenderResult } from 'vitest-browser-svelte';
import { deviceExercises } from '#lib/device-store.js';
import { currentSnackbar } from '#lib/snackbar/snackbar.svelte.js';
import { aliasOf } from '#lib/testing/exercise-screens.js';
import { main, type ExercisePageWorld } from '#lib/testing/exercise-page-screen.js';
import {
	deleteFromRowMenu,
	deletedSnackbar,
	expectNoUndoMessage,
	tapUndo,
	type ItemActionWorld
} from '#lib/testing/item-action-screen.js';
import ExerciseRow from './ExerciseRow.svelte';
import type { Exercise } from './exercises.js';

interface World {
	row: RenderResult<typeof ExerciseRow>;
	exercise: Exercise;
}

const unique = (name: string) => `${name} ${crypto.randomUUID().slice(0, 8)}`;

Given('a row for an Exercise {string} that nothing uses', async (world: World, name: string) => {
	const library = await deviceExercises();
	const added = await library.add({
		name: unique(name),
		primaryMuscle: 'quads',
		secondaryMuscles: [],
		timed: false
	});
	if (!added.ok) throw new Error(added.problem);
	world.exercise = (await library.find(added.id))!;
	world.row = await render(ExerciseRow, { exercise: world.exercise });
});

const menu = (world: World) => world.row.getByRole('menu');

When('the Owner asks for the actions of the row', async (world: World) => {
	await world.row.getByRole('button', { name: `More actions for ${world.exercise.name}` }).click();
	await expect.element(menu(world)).toBeVisible();
});

Then('the only action offered is {string}', (world: World, item: string) => {
	expect(
		menu(world)
			.getByRole('menuitem')
			.elements()
			.map((element) => element.textContent?.trim())
	).toEqual([item]);
});

Then('the {string} action has the focus', async (world: World, item: string) => {
	await expect.element(menu(world).getByRole('menuitem', { name: item })).toHaveFocus();
});

When('the Owner deletes {string} from its row', deleteFromRowMenu);

When('the Owner undoes the delete', tapUndo);

Then('the app confirms {string} was deleted', async (world: ItemActionWorld, name: string) => {
	await expect.element(deletedSnackbar(world)).toBeVisible();
	const message = deletedSnackbar(world).element();
	const text = `${aliasOf(world, name)} deleted`;
	expect(message.querySelector('.visually-hidden')?.textContent, 'read out').toBe(text);
	expect(message.querySelector('.shown')?.textContent, 'shown').toBe(text);
});

Then('the app still offers to undo it', async (world: ItemActionWorld) => {
	await expect.element(deletedSnackbar(world).getByRole('button', { name: 'Undo' })).toBeVisible();
});

Then('the app no longer offers to undo it', expectNoUndoMessage);

const couldNotUndo = () => page.getByRole('alertdialog', { name: "Couldn't undo" });

Given('the Owner tried to undo the delete', async (world: ItemActionWorld) => {
	await tapUndo(world);
	await expect.element(couldNotUndo()).toBeVisible();
});

Then('the app says why it could not undo: {string}', async (_world: World, text: string) => {
	await expect.element(couldNotUndo().getByText(text, { exact: true })).toBeVisible();
});

Then('the message is gone', async () => {
	await expect.element(couldNotUndo()).not.toBeInTheDocument();
});

When(
	'the Owner deletes the Exercise from its page',
	async (world: ExercisePageWorld & { titles?: Promise<string[]> }) => {
		world.titles = new Promise((resolve) => {
			const seen: string[] = [];
			const asked = performance.now();
			let deletedAt: number | undefined;
			const sample = () => {
				const heading = document.querySelector('main h1');
				seen.push(heading?.textContent?.trim() ?? '');
				if (currentSnackbar()?.text.endsWith(' deleted')) deletedAt ??= performance.now();
				if (deletedAt === undefined && performance.now() - asked >= 5000) {
					resolve([...seen, 'no delete within 5 s']);
				} else if (deletedAt === undefined || performance.now() - deletedAt < 400) {
					requestAnimationFrame(sample);
				} else resolve(seen);
			};
			requestAnimationFrame(sample);
		});
		await main(world).getByRole('button', { name: 'Delete', exact: true }).click();
	}
);

const inBar = (world: ExercisePageWorld, label: string) =>
	main(world).getByRole('button', { name: label, exact: true });

Then('the Exercise can be edited and deleted', async (world: ExercisePageWorld) => {
	await expect.element(inBar(world, 'Edit')).toBeVisible();
	await expect.element(inBar(world, 'Delete')).toBeVisible();
});

Then('the Exercise cannot be archived', async (world: ExercisePageWorld) => {
	await expect.element(inBar(world, 'Delete')).toBeVisible();
	expect(world.screen.getByRole('button', { name: /^Archive/ }).elements()).toEqual([]);
	expect(world.screen.getByRole('button', { name: /^More actions/ }).elements()).toEqual([]);
});
