import { DataTable, DocString, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { listOf, namesOf, type ExerciseWorld } from '../testing/exercise-world.js';
import { EXERCISE, byFirstLetter, nameContains, type Exercise } from './exercises.js';
import { idOf } from './library.steps.js';

interface World extends ExerciseWorld {
	found: (Exercise | undefined)[];
	seen: (string[] | undefined)[];
	stopLive: () => void;
	letters: [string, Exercise[]][];
	kept: Exercise[];
}

When(
	'a synced record arrives for the {ordinal} Exercise:',
	(world: World, id: string, record: DocString) =>
		world.store.write(EXERCISE.name, id, JSON.parse(String(record)) as Record<string, unknown>)
);

When('the Owner looks up {string} and an unknown id', async (world: World, name: string) => {
	world.found = [
		await world.exercises.find(await idOf(world, name)),
		await world.exercises.find('0193b3a0-0000-7000-8000-000000000000')
	];
});

Then('the look-up finds {string} and nothing', (world: World, name: string) => {
	expect(world.found).toEqual([expect.objectContaining({ name }), undefined]);
});

Given('the Owner watches the live list', async (world: World) => {
	world.seen = [];
	world.stopLive = world.exercises
		.live()
		.subscribe((list) => world.seen.push(list?.map((exercise) => exercise.name)));
	await expect.poll(() => world.seen.at(-1)).toEqual([]);
});

Then('the live list showed no Exercises and then {string}', async (world: World, name: string) => {
	await expect.poll(() => world.seen.at(-1)).toEqual([name]);
	expect(world.seen).toContainEqual([]);
	world.stopLive();
});

When('the list is split by first letter', async (world: World) => {
	world.letters = byFirstLetter(await world.exercises.list());
});

Then('the letters are:', (world: World, table: DataTable) => {
	expect(world.letters.map(([letter, list]) => ({ letter, Exercises: namesOf(list) }))).toEqual(
		table.hashes().map(({ letter, Exercises }) => ({ letter, Exercises: listOf(Exercises) }))
	);
});

Then('there are no letters', (world: World) => {
	expect(world.letters).toEqual([]);
});

When('the Owner filters the list by {string}', async (world: World, typed: string) => {
	world.kept = nameContains(await world.exercises.list(), typed);
});

Then('the filter keeps {string}', (world: World, kept: string) => {
	expect(namesOf(world.kept)).toEqual(listOf(kept));
});
