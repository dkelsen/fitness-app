import { expect, it } from 'vitest';
import ExercisesPage from '../../routes/exercises/+page.svelte';
import { countColour, openPage, type ListPageWorld } from '../testing/list-page-screen.js';
import { colorOfToken } from '../testing/measure.js';

it('All counts are muted', async () => {
	const world = {} as ListPageWorld;
	await openPage(world, ExercisesPage);

	for (const name of ['Chest', 'Legs', 'All Exercises']) {
		expect(await countColour(world, name), name).toBe(colorOfToken('--muted'));
	}
});
