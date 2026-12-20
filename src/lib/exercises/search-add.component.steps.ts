import { Given, Then, When } from 'quickpickle';
import { createRawSnippet } from 'svelte';
import { expect } from 'vitest';
import { userEvent } from 'vitest/browser';
import { navigations, page as router } from '../testing/fake-router.svelte.js';
import { render, type RenderResult } from 'vitest-browser-svelte';
import ExerciseSearch from './ExerciseSearch.svelte';
import type { Exercise } from './exercises.js';
import { muscleGroupOf, type MuscleKey } from './muscles.js';

interface World {
	search: RenderResult<typeof ExerciseSearch>;
	exercises: Exercise[];
}

const idOf = (world: World, name: string) =>
	world.exercises.find((exercise) => exercise.name === name)?.id;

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
		world.exercises = table.hashes().map(exerciseOf);
		world.search = await render(ExerciseSearch, {
			exercises: world.exercises,
			onPage: ON_PAGE[onPage],
			title: onPage,
			children: createRawSnippet(() => ({ render: () => '<p>page</p>' }))
		});
		await expect.element(world.search.getByText('page')).toBeVisible();
		expect(searchView(world).elements()).toHaveLength(0);
	}
);

const searchView = (world: World) =>
	world.search.getByRole('dialog', { name: 'Search Exercises', exact: true });

Given(
	'the Owner came back to the {word} page from a result of the search {string}, next to:',
	async (
		world: World,
		onPage: string,
		typed: string,
		table: { hashes(): Record<string, string>[] }
	) => {
		router.state = { search: typed };
		world.exercises = table.hashes().map(exerciseOf);
		world.search = await render(ExerciseSearch, {
			exercises: world.exercises,
			onPage: ON_PAGE[onPage],
			title: onPage,
			children: createRawSnippet(() => ({ render: () => '<p>page</p>' }))
		});
	}
);

When('the Owner presses Escape', async (world: World) => {
	await world.search.getByRole('searchbox', { name: 'Search Exercises' }).click();
	await userEvent.keyboard('{Escape}');
});

When('the Owner opens the result {string}', async (world: World, name: string) => {
	const label = searchView(world).getByText(name, { exact: true });
	await expect.element(label).toBeVisible();
	await label.click();
});

Then('the search is closed', async (world: World) => {
	await expect.element(searchView(world)).not.toBeInTheDocument();
	expect(router.state.sheets ?? []).toEqual([]);
});

Then('the search is open with {string}', async (world: World, typed: string) => {
	await expect
		.element(world.search.getByRole('searchbox', { name: 'Search Exercises' }))
		.toHaveValue(typed);
});

Then('the app opened the page of {string}', async (world: World, name: string) => {
	await expect.poll(() => navigations.at(-1)).toBe(`/exercises/${idOf(world, name)}`);
	expect(router.url.pathname).toBe(`/exercises/${idOf(world, name)}`);
	expect(router.state).toEqual({});
});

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

Then(
	'when the Owner searches for {string}, the search says {string}',
	async (world: World, typed: string, text: string) => {
		await world.search.getByRole('button', { name: 'Search Exercises', exact: true }).click();
		await world.search.getByRole('searchbox', { name: 'Search Exercises' }).fill(typed);
		await expect.element(world.search.getByRole('status')).toHaveTextContent(text);
	}
);
