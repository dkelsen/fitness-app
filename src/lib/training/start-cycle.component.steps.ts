import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { page } from 'vitest/browser';
import { back } from '#lib/testing/fake-router.svelte.js';
import {
	givenTrainableProgram,
	openPage,
	programChoice,
	startForm,
	weeksField,
	type TrainingScreen as World
} from '#lib/testing/training-screen.js';

Given(
	'the form "Start a Cycle" with {string} picked and {int} Cycle Weeks',
	async (world: World, name: string, weeks: number) => {
		await givenTrainableProgram('Push Pull Legs');
		await givenTrainableProgram(name);
		await openPage(world, '/');
		await page.getByRole('button', { name: 'Start a Cycle', exact: true }).click();
		await programChoice(name).click();
		await weeksField().fill(String(weeks));
	}
);

When('the Owner goes Back and taps "Keep editing"', async () => {
	await back();
	const keep = page.getByRole('button', { name: 'Keep editing', exact: true });
	await keep.click();
	await expect.element(keep).not.toBeInTheDocument();
});

Then(
	'the form still has {string} picked and {int} Cycle Weeks',
	async (_world: World, name: string, weeks: number) => {
		await expect.element(startForm()).toBeVisible();
		await expect.element(programChoice(name)).toBeChecked();
		await expect.element(weeksField()).toHaveValue(String(weeks));
	}
);
