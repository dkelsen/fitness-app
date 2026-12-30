import { expect, it } from 'vitest';
import ExercisesPage from '../../routes/exercises/+page.svelte';
import {
	expectSearchFillsScreen,
	expectSearchReady,
	groupLink,
	openPage,
	searchBar,
	type ListPageWorld
} from '../testing/list-page-screen.js';

it('The search bar sits at the top of the content and opens search full screen', async () => {
	const world = {} as ListPageWorld;
	await openPage(world, ExercisesPage);
	const chest = world.search.getByRole('link', { name: /^Chest/ });
	await expect.element(chest).toBeVisible();
	const firstGroup = groupLink(world, 'Chest').element().getBoundingClientRect();
	const bar = searchBar(world).element().getBoundingClientRect();

	await searchBar(world).click();

	expect(bar.y).toBeLessThan(firstGroup.y);
	expect(bar.height).toBeGreaterThanOrEqual(48);
	await expectSearchFillsScreen(world);
	await expectSearchReady(world, 'Search Exercises');
});
