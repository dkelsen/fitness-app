import { page } from 'vitest/browser';
import { afterEach, expect, it, vi } from 'vitest';
import { deviceExercises, devicePrograms } from '#lib/device-store.js';
import { back, page as router } from '#lib/testing/fake-router.svelte.js';
import { givenDaysDone } from '#lib/testing/progress-screen.js';
import {
	finishDay,
	givenTrainableProgram,
	logSets,
	openPage,
	placeOf,
	startCycleOf,
	type TrainingScreen
} from '#lib/testing/training-screen.js';

afterEach(() => {
	vi.useRealTimers();
});

async function givenFinishedCableFly() {
	const id = await givenTrainableProgram('Push Pull Legs');
	await startCycleOf(id);
	const programs = await devicePrograms();
	const [day] = await programs.workoutDays(id);
	const [planned] = await programs.prescriptions(day.id);
	await logSets(planned, ['20 × 10']);
	await finishDay(await placeOf(1, 1));
}

it('searches Progress and closes the search with Back', async () => {
	await givenFinishedCableFly();
	await openPage({} as TrainingScreen, '/progress');
	const opener = page.getByRole('button', { name: 'Search Exercises' });
	await opener.click();
	const search = page.getByRole('dialog', { name: 'Search Exercises' });
	await search.getByRole('searchbox').fill('fly');
	await expect.element(search.getByText('1 Exercise')).toBeVisible();
	await expect.element(search.getByText('Cable Fly')).toBeVisible();
	await search.getByRole('button', { name: 'Back' }).click();
	await expect.element(search).not.toBeInTheDocument();
	await expect.element(opener).toHaveFocus();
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
