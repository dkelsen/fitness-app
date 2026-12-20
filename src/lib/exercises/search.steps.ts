import { DataTable, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { listOf, namesOf, type ExerciseWorld } from '../testing/exercise-world.js';
import type { Exercise } from './exercises.js';
import { muscleGroupOf } from './muscles.js';
import {
	closeMatchTag,
	closeMatches,
	searchExercises,
	searchInList,
	type ListSearchResult,
	type SearchResult
} from './search.js';

interface World extends ExerciseWorld {
	search: SearchResult;
	closeMatches: Exercise[];
	pageSearch: ListSearchResult;
}

const ON_PAGE: Record<string, (exercise: Exercise) => boolean> = {
	Arms: (exercise) =>
		!exercise.archived &&
		!!exercise.primaryMuscle &&
		muscleGroupOf(exercise.primaryMuscle) === 'Arms',
	All: (exercise) => !exercise.archived,
	Archived: (exercise) => exercise.archived
};

When('the Owner searches for {string}', async (world: World, typed: string) => {
	world.search = searchExercises(await world.exercises.list(), typed);
});

Then('the search finds {string}', (world: World, found: string) => {
	expect(namesOf(world.search.found)).toEqual(listOf(found));
});

Then('the Archived matches are {string}', (world: World, archived: string) => {
	expect(namesOf(world.search.archived)).toEqual(listOf(archived));
});

When('the Owner types the name {string}', async (world: World, typed: string) => {
	world.closeMatches = closeMatches(await world.exercises.list(), typed);
});

Then('"Already have it?" shows {string}', (world: World, shown: string) => {
	expect(namesOf(world.closeMatches)).toEqual(listOf(shown));
});

Then('"Already have it?" shows:', (world: World, table: DataTable) => {
	expect(
		world.closeMatches.map((match) => ({ name: match.name, tag: closeMatchTag(match) }))
	).toEqual(table.hashes());
});

When(
	/^the Owner searches the (Arms|All|Archived) page for "([^"]*)"$/,
	async (world: World, page: string, typed: string) => {
		world.pageSearch = searchInList(await world.exercises.list(), typed, ON_PAGE[page]);
	}
);

Then(
	'the page search shows {string} here, {string} elsewhere and {string} as Archived',
	(world: World, here: string, elsewhere: string, archived: string) => {
		expect({
			here: namesOf(world.pageSearch.here),
			elsewhere: namesOf(world.pageSearch.elsewhere),
			archived: namesOf(world.pageSearch.archived)
		}).toEqual({ here: listOf(here), elsewhere: listOf(elsewhere), archived: listOf(archived) });
	}
);
