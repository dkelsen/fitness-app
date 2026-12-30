import { it } from 'vitest';
import {
	addArchivedExercise,
	expectContentUnderSearchBar,
	expectExerciseCount,
	expectFieldInPlaceOfHint,
	expectLinkHeight,
	expectMutedCountLine,
	expectNoSearchBarInTopBar,
	expectSameTextColour,
	expectScreenReaderTitle,
	expectSearchBarInTopBar,
	expectSearchBarSays,
	expectSearchGrowth,
	hubLink,
	main,
	openExercisesPage,
	tapSearchBar
} from '../../lib/testing/exercises-page-screen.js';
import { useFullMotion } from '../../lib/testing/full-motion.js';
import { expectNoBrowserPressLook, expectStateLayer, holdPress } from '../../lib/testing/press.js';
import { expect } from 'vitest';

async function pressOn(name: string) {
	const world = await openExercisesPage('Exercises');
	await expect.element(hubLink(world, name)).toBeVisible();
	const press = holdPress(hubLink(world, name));
	await expectStateLayer(hubLink(world, name).element(), press);
	expectNoBrowserPressLook(hubLink(world, name).element());
}

async function countStyleOn(name: string) {
	await addArchivedExercise('Count Squat');
	await expectMutedCountLine(await openExercisesPage(name));
}

it('The Exercises page shows how many Exercises there are and All Exercises, 48 pixels tall', async () => {
	const world = await openExercisesPage('Exercises');

	await expectExerciseCount(world);
	await expectLinkHeight(world, 'All Exercises', 48);
	await expectSearchBarSays(world, 'Search Exercises');
});

it('On the Exercises page the search bar is the top app bar, 24 pixels from the edges', async () => {
	const world = await openExercisesPage('Exercises');

	await expectSearchBarInTopBar(world);
	await expectScreenReaderTitle(world, 'Exercises');
	await expectContentUnderSearchBar(world);
	await tapSearchBar(world);
	await expectFieldInPlaceOfHint(world);
});

it('A sub-page has its title in the top app bar and the search bar under it', async () => {
	const world = await openExercisesPage('All Exercises');

	await expect
		.element(main(world).getByRole('heading', { level: 1, name: 'All Exercises', exact: true }))
		.toBeVisible();
	await expectNoSearchBarInTopBar(world);
	await expectSearchBarSays(world, 'Search Exercises');
});

it('A press on "<link>" shows a state layer, and no browser tap highlight or text selection | Chest |', async () => {
	await pressOn('Chest');
});

it('A press on "<link>" shows a state layer, and no browser tap highlight or text selection | All Exercises |', async () => {
	await pressOn('All Exercises');
});

it('Search grows from the bar on the spatial curve, and changes colour on the effects curve', async () => {
	await useFullMotion();
	const world = await openExercisesPage('Exercises');

	await tapSearchBar(world);

	await expectSearchGrowth();
});

it('<page> shows its count in the one count style: a muted lead line "n Exercises", as written | Exercises |', async () => {
	await countStyleOn('Exercises');
});

it('<page> shows its count in the one count style: a muted lead line "n Exercises", as written | All Exercises |', async () => {
	await countStyleOn('All Exercises');
});

it('<page> shows its count in the one count style: a muted lead line "n Exercises", as written | Archived |', async () => {
	await countStyleOn('Archived');
});

it('"All Exercises" is a link in the text colour of the Muscle Group links, not muted', async () => {
	const world = await openExercisesPage('Exercises');

	await expectSameTextColour(world, 'All Exercises', 'Chest');
});
