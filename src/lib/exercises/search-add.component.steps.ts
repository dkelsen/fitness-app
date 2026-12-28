import { Given, Then, When } from 'quickpickle';
import { createRawSnippet } from 'svelte';
import { expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { back, navigations, page as router, resetRouter } from '../testing/fake-router.svelte.js';
import { render, type RenderResult } from 'vitest-browser-svelte';
import NavBar from '../components/NavBar.svelte';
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
	archived: false,
	note: ''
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

function renderSearch(world: World, onPage: string) {
	return render(ExerciseSearch, {
		exercises: world.exercises,
		onPage: ON_PAGE[onPage],
		title: onPage,
		children: createRawSnippet(() => ({ render: () => '<p>page</p>' }))
	});
}

Given(
	'the Owner opened the result {string} of the search {string} on the Exercises page, next to:',
	async (
		world: World,
		name: string,
		typed: string,
		table: { hashes(): Record<string, string>[] }
	) => {
		await resetRouter('/exercises');
		world.exercises = table.hashes().map(exerciseOf);
		world.search = await renderSearch(world, 'All');
		await render(NavBar);
		await world.search.getByRole('button', { name: 'Search Exercises', exact: true }).click();
		await world.search.getByRole('searchbox', { name: 'Search Exercises' }).fill(typed);
		await searchView(world).getByText(name, { exact: true }).click();
		await expect.poll(() => router.url.pathname).toBe(`/exercises/${idOf(world, name)}`);
		await world.search.unmount();
	}
);

When(
	'the Owner picks Exercises in the navigation bar, and the Exercises page opens',
	async (world: World) => {
		const exercises = page.getByRole('navigation', { name: 'Main' }).getByRole('button', {
			name: /^Exercises/
		});
		await exercises.click();
		await expect.poll(() => router.url.pathname).toBe('/exercises');
		world.search = await renderSearch(world, 'All');
		await expect.element(world.search.getByText('page')).toBeVisible();
	}
);

Then('the app is on {string} with the search closed', async (world: World, path: string) => {
	await new Promise((resolve) => setTimeout(resolve));
	expect(router.url.pathname).toBe(path);
	expect(searchView(world).elements()).toHaveLength(0);
	expect(router.state.sheets ?? []).toEqual([]);
});

Then('after a reload of the page, the search stays closed', async (world: World) => {
	await world.search.unmount();
	world.search = await renderSearch(world, 'All');
	await expect.element(world.search.getByText('page')).toBeVisible();
	await new Promise((resolve) => setTimeout(resolve));
	expect(searchView(world).elements()).toHaveLength(0);
});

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

When(
	'the Owner opens the result {string} with the keyboard',
	async (world: World, name: string) => {
		const link = searchView(world).getByRole('link', { name: new RegExp(`^${name}`) });
		await expect
			.element(searchView(world).getByRole('button', { name: `More actions for ${name}` }))
			.toBeVisible();
		(link.element() as HTMLElement).focus();
		await expect.element(link).toHaveFocus();
		await userEvent.keyboard('{Enter}');
	}
);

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
	await expect.element(searchView(world).getByRole('status')).toHaveTextContent(text);
});

Then('the search offers no Add', async (world: World) => {
	await expect.element(searchView(world).getByRole('status')).toBeVisible();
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
		await expect.element(searchView(world).getByRole('status')).toHaveTextContent(text);
	}
);

When('the Owner comes back to the Exercises page', async (world: World) => {
	await back();
	world.search = await renderSearch(world, 'All');
});

Then('the result {string} has the focus', async (world: World, name: string) => {
	await expect
		.element(searchView(world).getByRole('link', { name: new RegExp(`^${name}`) }))
		.toHaveFocus();
});
