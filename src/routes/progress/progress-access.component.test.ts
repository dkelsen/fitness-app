import { afterEach, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { deviceExercises, deviceTraining } from '#lib/device-store.js';
import { page as router } from '#lib/testing/fake-router.svelte.js';
import {
	givenDaysDone,
	requiredIdOnDevice,
	tapInProgress,
	tuesdays
} from '#lib/testing/progress-screen.js';
import { openPage, type TrainingScreen } from '#lib/testing/training-screen.js';

afterEach(() => {
	vi.useRealTimers();
});

it('says "Archived" under the name of an Archived Exercise', async () => {
	await givenDaysDone('Back Squat', ['22 December']);
	await (await deviceExercises()).archive(await requiredIdOnDevice('Back Squat'));
	const world = {} as TrainingScreen;
	await tapInProgress(world, 'Back Squat');

	const main = world.screen.getByRole('main');
	await expect.element(main.getByText('Archived', { exact: true })).toBeVisible();
});

async function givenSampleRows() {
	await (await deviceTraining()).loadSample();
	const world = {} as TrainingScreen;
	await openPage(world, '/progress');
	await expect.element(world.screen.getByRole('main').getByRole('link').first()).toBeVisible();
	return world;
}

const rowsIn = (region: Element) => [...region.querySelectorAll<HTMLElement>('li a')];

async function movesAndOpens(region: Element) {
	const [first, second] = rowsIn(region);
	first.focus();
	await userEvent.keyboard('{ArrowDown}');
	expect(document.activeElement).toBe(second);
	await userEvent.keyboard('{ArrowUp}');
	expect(document.activeElement).toBe(first);
	let opened = false;
	first.addEventListener('click', (event) => {
		event.preventDefault();
		opened = true;
	});
	await userEvent.keyboard(' ');
	expect(opened).toBe(true);
}

it('moves between the rows with the arrow keys, and opens one with Space', async () => {
	const world = await givenSampleRows();
	await movesAndOpens(world.screen.getByRole('main').element());
});

it('moves between the search results with the arrow keys, and opens one with Space', async () => {
	const world = await givenSampleRows();
	await world.screen.getByRole('button', { name: 'Search Exercises' }).click();
	const search = world.screen.getByRole('dialog', { name: 'Search Exercises' });
	await search.getByRole('searchbox').fill('sample');
	await expect.element(search.getByRole('link').first()).toBeVisible();
	await movesAndOpens(search.element());
});

it('moves the focus to the first newly shown day after "Show all"', async () => {
	await givenDaysDone('Back Squat', tuesdays('24 November', '29 December'));
	const world = {} as TrainingScreen;
	await tapInProgress(world, 'Back Squat');
	const main = world.screen.getByRole('main');

	await main.getByRole('button', { name: 'Show all' }).click();

	await expect.poll(() => document.activeElement?.textContent).toContain('Tue 24 November');
	expect(document.activeElement?.tagName).toBe('LI');
});

it('says why the page of an Exercise without results has nothing', async () => {
	router.params = { id: 'nope' };
	const world = {} as TrainingScreen;
	await openPage(world, '/progress/nope', { id: 'nope' });

	await expect
		.element(world.screen.getByText('This Exercise has no results on this Device.'))
		.toBeVisible();
});
