import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import {
	givenLifts,
	givenNeverDone,
	progressOf,
	type ProgressWorld as World
} from '../testing/progress-world.js';
import { searchProgress } from './training.js';

Given(
	/^the Owner last did the Archived (.+) on (\d+ \w+)$/,
	async (world: World, exercise: string, day: string) => {
		await givenLifts(world, [{ exercise, finished: `${day} 12:00`, archived: true }]);
	}
);

Given(/^the Owner never did (.+)$/, async (world: World, exercise: string) => {
	await givenNeverDone(world, exercise);
});

When('the Owner searches Progress for {string}', async (world: World, query: string) => {
	world.found = searchProgress(await progressOf(world), query);
});

Then('the search shows {string}', (world: World, names: string) => {
	expect(world.found.map(({ name }) => name).join(', ')).toBe(names);
});

Then('the search shows no Exercise', (world: World) => {
	expect(world.found).toEqual([]);
});
