import { DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { openLibrary, type ExerciseWorld } from '../testing/exercise-world.js';
import {
	addedByYou,
	allExercises,
	archivedExercises,
	byPrimaryMuscle,
	countByMuscleGroup,
	exerciseCount
} from './browse.js';
import type { Exercise } from './exercises.js';
import { expectExercises } from './library.steps.js';
import type { MuscleGroupName } from './muscles.js';

interface World extends ExerciseWorld {
	counts: Record<string, number>;
	page: Exercise[];
	muscles: string;
	countText: string;
}

const names = (list: readonly Exercise[]) => list.map((exercise) => exercise.name).join(', ');

const PAGES: Record<string, (list: readonly Exercise[]) => Exercise[]> = {
	'Added by you': addedByYou,
	All: allExercises,
	Archived: archivedExercises
};

When('the Owner looks at the Muscle Groups', async (world: World) => {
	world.counts = countByMuscleGroup(await world.exercises.list());
});

Then('the counts are:', (world: World, table: DataTable) => {
	const [counts] = table.hashes();
	expect(world.counts).toEqual(
		Object.fromEntries(Object.entries(counts).map(([group, n]) => [group, Number(n)]))
	);
});

When(
	/^the Owner opens the (Chest|Back|Shoulders|Arms|Legs|Core) page$/,
	async (world: World, group: MuscleGroupName) => {
		world.muscles = byPrimaryMuscle(await world.exercises.list(), group)
			.map(([muscle, list]) => `${muscle}: ${names(list)}`)
			.join('; ');
	}
);

Then('the page shows {string}', (world: World, muscles: string) => {
	expect(world.muscles).toBe(muscles);
});

When(
	/^the Owner opens the (Added by you|All|Archived) page$/,
	async (world: World, page: string) => {
		world.page = PAGES[page](await world.exercises.list());
	}
);

Then('the page lists {string}', (world: World, listed: string) => {
	expect(names(world.page)).toBe(listed);
});

When('the count is {int}', (world: World, n: number) => {
	world.countText = exerciseCount(n);
});

Then('it reads {string}', (world: World, text: string) => {
	expect(world.countText).toBe(text);
});

Given('a new Device with the starter Exercises', (world: World) =>
	openLibrary(world, { starters: true })
);

Then(
	'the page holds {int} Exercises, among them:',
	(world: World, count: number, table: DataTable) => {
		expect(world.page).toHaveLength(count);
		const shown = table.hashes().map((row) => world.page.find(({ name }) => name === row.name)!);
		expectExercises(shown, table);
	}
);
