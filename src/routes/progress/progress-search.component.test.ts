import { afterEach, expect, it, vi } from 'vitest';
import { deviceExercises } from '#lib/device-store.js';
import { back, page as router } from '#lib/testing/fake-router.svelte.js';
import { givenDaysDone } from '#lib/testing/progress-screen.js';
import { openPage, type TrainingScreen } from '#lib/testing/training-screen.js';

afterEach(() => {
	vi.useRealTimers();
});

it('Back from a search result opens the search again with the same text', async () => {
	const world = {} as TrainingScreen;
	await givenDaysDone('Back Squat', ['22 December']);
	await openPage(world, '/progress');
	const found = (await (await deviceExercises()).list()).find((one) => one.name === 'Back Squat');
	router.params = { id: found!.id };
	await world.screen.getByRole('button', { name: 'Search Exercises' }).click();
	const search = world.screen.getByRole('dialog', { name: 'Search Exercises' });
	await search.getByRole('searchbox').fill('squat');
	const result = search.getByRole('link', { name: /^Back Squat / });
	await result.click();
	await expect
		.element(world.screen.getByRole('heading', { level: 1, name: 'Back Squat' }))
		.toBeInTheDocument();

	await back();

	await expect.element(search.getByRole('searchbox')).toHaveValue('squat');
	await expect.element(result).toHaveFocus();
});
