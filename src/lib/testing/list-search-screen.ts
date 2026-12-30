import { createRawSnippet } from 'svelte';
import { expect } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import ExerciseSearch from '../exercises/ExerciseSearch.svelte';
import type { Exercise } from '../exercises/exercises.js';
import { muscleGroupOf, type MuscleKey } from '../exercises/muscles.js';

export interface ListSearchWorld {
	search: RenderResult<typeof ExerciseSearch>;
	exercises: Exercise[];
}

export const exerciseOf = (row: Record<string, string>, index: number): Exercise => ({
	id: `exercise-${index}`,
	name: row.name,
	...(row['stored as'] ? { storedName: row['stored as'] } : {}),
	primaryMuscle: row['primary Muscle'] as MuscleKey,
	secondaryMuscles: [],
	timed: false,
	archived: false,
	note: ''
});

export const ON_PAGE: Record<string, (exercise: Exercise) => boolean> = {
	All: () => true,
	Arms: (exercise) => !!exercise.primaryMuscle && muscleGroupOf(exercise.primaryMuscle) === 'Arms'
};

export function renderSearch(world: ListSearchWorld, onPage: string) {
	return render(ExerciseSearch, {
		exercises: world.exercises,
		onPage: ON_PAGE[onPage],
		title: onPage,
		children: createRawSnippet(() => ({ render: () => '<p>page</p>' }))
	});
}

export const searchDialog = (world: ListSearchWorld) =>
	world.search.getByRole('dialog', { name: 'Search Exercises', exact: true });

export async function openListSearch(
	world: ListSearchWorld,
	onPage: string,
	rows: Record<string, string>[]
) {
	world.exercises = rows.map(exerciseOf);
	world.search = await renderSearch(world, onPage);
	await expect.element(world.search.getByText('page')).toBeVisible();
	expect(searchDialog(world).elements()).toHaveLength(0);
}

export async function searchThePage(world: ListSearchWorld, typed: string) {
	await world.search.getByRole('button', { name: 'Search Exercises', exact: true }).click();
	await world.search.getByRole('searchbox', { name: 'Search Exercises' }).fill(typed);
}
