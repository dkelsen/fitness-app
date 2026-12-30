import { Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import { deviceExercises, deviceStore } from '#lib/device-store.js';
import { EXERCISE } from '#lib/exercises/exercises.js';
import {
	addArchivedExercise,
	expectExerciseCount,
	expectScreenReaderTitle,
	expectSearchBarSays,
	hubLink,
	main,
	searchBar,
	type ExercisesPageWorld as World
} from '#lib/testing/exercises-page-screen.js';

Then('the page shows how many Exercises there are', async (world: World) => {
	await expectExerciseCount(world);
});

Then('the Owner can go to {string}', async (world: World, name: string) => {
	await expect.element(hubLink(world, name)).toBeVisible();
});

Then('the Owner can search Exercises', async (world: World) => {
	await expectSearchBarSays(world, 'Search Exercises');
});

Then('a screen reader names the page {string}', async (world: World, title: string) => {
	await expectScreenReaderTitle(world, title);
});

Then('the Owner is told {string}', async (world: World, text: string) => {
	await expect.element(main(world).getByText(text, { exact: true })).toBeVisible();
});

Given('the Device holds no Exercises', async () => {
	const library = await deviceExercises();
	const store = await deviceStore();
	for (const exercise of await library.list()) await store.remove(EXERCISE.name, exercise.id);
	expect(await library.list()).toEqual([]);
});

Given('the Device holds the Archived Exercise {string}', async (_world: World, name: string) => {
	await addArchivedExercise(name);
});

Then('the Owner is offered no search', async (world: World) => {
	await expect.element(main(world)).toBeVisible();
	expect(searchBar(world).elements()).toHaveLength(0);
});

Then('the Owner is offered no way to add an Exercise', async (world: World) => {
	await expect.element(main(world)).toBeVisible();
	expect(
		world.screen.getByRole('button', { name: 'Add Exercise', exact: true }).elements()
	).toHaveLength(0);
});
