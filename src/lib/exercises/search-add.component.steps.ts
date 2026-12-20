import { Given, Then, When } from 'quickpickle';
import { createRawSnippet } from 'svelte';
import { expect } from 'vitest';
import { page as router } from '../testing/fake-router.svelte.js';
import { render, type RenderResult } from 'vitest-browser-svelte';
import ExerciseSearch from './ExerciseSearch.svelte';
import type { Exercise } from './exercises.js';
import { muscleGroupOf, type MuscleKey } from './muscles.js';

interface World {
	search: RenderResult<typeof ExerciseSearch>;
}

const exerciseOf = (row: Record<string, string>, index: number): Exercise => ({
	id: `exercise-${index}`,
	name: row.name,
	...(row['stored as'] ? { storedName: row['stored as'] } : {}),
	primaryMuscle: row['primary Muscle'] as MuscleKey,
	secondaryMuscles: [],
	timed: false,
	archived: false
});

const ON_PAGE: Record<string, (exercise: Exercise) => boolean> = {
	All: () => true,
	Arms: (exercise) => !!exercise.primaryMuscle && muscleGroupOf(exercise.primaryMuscle) === 'Arms'
};

Given(
	'the Owner is on the {word} page, next to:',
	async (world: World, onPage: string, table: { hashes(): Record<string, string>[] }) => {
		router.state = {};
		world.search = await render(ExerciseSearch, {
			exercises: table.hashes().map(exerciseOf),
			onPage: ON_PAGE[onPage],
			title: onPage,
			children: createRawSnippet(() => ({ render: () => '<p>page</p>' }))
		});
	}
);

When('the Owner searches for {string}', async (world: World, typed: string) => {
	await world.search.getByRole('button', { name: 'Search Exercises', exact: true }).click();
	await world.search.getByRole('searchbox', { name: 'Search Exercises' }).fill(typed);
});

Then('the search says {string}', async (world: World, text: string) => {
	await expect.element(world.search.getByRole('status')).toHaveTextContent(text);
});

Then('the search offers no Add', async (world: World) => {
	await expect.element(world.search.getByRole('status')).toBeVisible();
	expect(world.search.getByRole('button', { name: /^Add “/ }).elements()).toHaveLength(0);
});

Then('the search offers {string}', async (world: World, label: string) => {
	await expect
		.element(world.search.getByRole('button', { name: label, exact: true }))
		.toBeVisible();
});
