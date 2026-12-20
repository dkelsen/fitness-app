import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import { deviceExercises } from '#lib/device-store.js';
import { page as router } from '../testing/fake-router.svelte.js';
import ExerciseRow from './ExerciseRow.svelte';
import type { Exercise } from './exercises.js';

interface World {
	row: RenderResult<typeof ExerciseRow>;
	exercise: Exercise;
}

const unique = (name: string) => `${name} ${crypto.randomUUID().slice(0, 8)}`;

Given('a row for an Exercise {string} that nothing uses', async (world: World, name: string) => {
	router.state = {};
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

When('the Owner opens the ⋮ menu of the row', async (world: World) => {
	await world.row.getByRole('button', { name: `More actions for ${world.exercise.name}` }).click();
	await expect.element(menu(world)).toBeVisible();
});

Then('the menu holds only {string}', (world: World, item: string) => {
	expect(
		menu(world)
			.getByRole('menuitem')
			.elements()
			.map((element) => element.textContent?.trim())
	).toEqual([item]);
});

Then('{string} in the menu has the focus', async (world: World, item: string) => {
	await expect.element(menu(world).getByRole('menuitem', { name: item })).toHaveFocus();
});

Then('{string} in the menu shows below the row, in full', async (world: World, item: string) => {
	await Promise.all(
		menu(world)
			.element()
			.getAnimations({ subtree: true })
			.map((animation) => animation.finished)
	);
	const row = world.row.container.firstElementChild!.getBoundingClientRect();
	const itemBox = menu(world)
		.getByRole('menuitem', { name: item })
		.element()
		.getBoundingClientRect();
	expect(itemBox.bottom).toBeGreaterThan(row.bottom);
	const shownAt = document
		.elementFromPoint(itemBox.x + itemBox.width / 2, itemBox.bottom - 4)
		?.closest('[role="menuitem"]')?.textContent;
	expect(shownAt).toContain(item);
});
