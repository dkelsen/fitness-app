import { it } from 'vitest';
import { expectExit } from '../testing/expect-exit.js';
import { back } from '../testing/fake-router.svelte.js';
import { useFullMotion } from '../testing/full-motion.js';
import {
	expectBandBelowField,
	expectSearchBarAway,
	expectSearchBarExit,
	expectSearchBarUnderTopBar,
	openAllList,
	scrollBy,
	type ListPageWorld
} from '../testing/list-page-screen.js';
import {
	openListSearch,
	searchThePage,
	type ListSearchWorld
} from '../testing/list-search-screen.js';

async function onAllListWithRows() {
	const world = {} as ListPageWorld;
	await openAllList(world);
	return world;
}

it('The search bar scrolls away with the list and comes back on scroll up', async () => {
	const world = await onAllListWithRows();

	await scrollBy(800);
	await expectSearchBarAway(world);
	await scrollBy(-40);
	await expectSearchBarUnderTopBar(world);
});

it('The search bar that comes back on scroll up has 16 px of its band below the field, as the search app bar has', async () => {
	const world = await onAllListWithRows();

	await scrollBy(800);
	await scrollBy(-40);

	await expectSearchBarUnderTopBar(world);
	await expectBandBelowField(world, 16);
});

it('Back closes the search with a 200 ms exit', async () => {
	await useFullMotion();
	const world = {} as ListSearchWorld;
	await openListSearch(world, 'All', [
		{ name: 'Pec Deck', 'stored as': '', 'primary Muscle': 'chest' }
	]);
	await searchThePage(world, 'pec');

	await back();

	await expectExit(
		({ target }) => target.matches('[role="dialog"][aria-label="Search Exercises"]'),
		200
	);
});

it('The search bar hides with the 200 ms exit', async () => {
	await useFullMotion();
	const world = await onAllListWithRows();

	await scrollBy(800);

	await expectSearchBarExit(world, 200);
});
