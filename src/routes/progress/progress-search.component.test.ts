import { page } from 'vitest/browser';
import { expect, it } from 'vitest';
import { devicePrograms, deviceTraining } from '#lib/device-store.js';
import { ROTATIONS } from '#lib/testing/rotations.js';
import {
	finishDay,
	givenTrainableProgram,
	logSets,
	openPage,
	placeOf,
	startCycleOf,
	type TrainingScreen
} from '#lib/testing/training-screen.js';

async function givenFinishedCableFly() {
	const id = await givenTrainableProgram(Object.keys(ROTATIONS)[0]);
	await startCycleOf(id);
	const programs = await devicePrograms();
	const [day] = await programs.workoutDays(id);
	const [planned] = await programs.prescriptions(day.id);
	await deviceTraining();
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
