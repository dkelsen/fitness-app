import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import {
	givenDayPlanned,
	openLoggingPage,
	type TrainingScreen as World
} from '#lib/testing/training-screen.js';

Given(
	"today's plan holds {string} and {string}",
	async (world: World, first: string, second: string) => {
		await givenDayPlanned('Push', [{ exercise: first }, { exercise: second }]);
		await openLoggingPage(world);
	}
);

When('the Owner opens the Swap picker for {string}', async (world: World, exercise: string) => {
	const { screen } = world;
	await screen.getByRole('button', { name: `More actions for ${exercise}`, exact: true }).click();
	await screen.getByRole('menuitem', { name: 'Swap Exercise', exact: true }).click();
});

Then('{string} is disabled', async (world: World, exercise: string) => {
	const picker = world.screen.getByRole('dialog', { name: /^Swap / });
	await picker.getByRole('searchbox').fill(exercise);
	await expect.element(picker.getByRole('radio', { name: exercise, exact: true })).toBeDisabled();
});
