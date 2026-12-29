import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import {
	givenTrainableProgram,
	openPage,
	startCycleOf,
	type TrainingScreen as World
} from '#lib/testing/training-screen.js';

const ABOVE_SHARED_STEP = 1;

const main = (world: World) => world.screen.getByRole('main');

Given('the page of the next Cycle Day, {string}', async (world: World, name: string) => {
	await startCycleOf(await givenTrainableProgram('Push Pull Legs'));
	await openPage(world, '/');
	const next = main(world)
		.getByRole('listitem')
		.filter({ hasText: 'Next' })
		.filter({ hasText: name });
	await next.getByText(name, { exact: true }).click();
});

When('the Owner opens Cycle Day {int}', async (world: World, day: number) => {
	await main(world)
		.getByRole('link', { name: new RegExp(`^Cycle Day ${day}\\b`) })
		.click();
	await expect
		.element(main(world).getByRole('button', { name: 'Back', exact: true }))
		.toBeVisible();
});

When(
	'the Owner taps "Skip this Cycle Day"',
	async (world: World) => {
		await main(world).getByRole('button', { name: 'More actions', exact: true }).click();
		await world.screen.getByRole('menuitem', { name: 'Skip this Cycle Day', exact: true }).click();
	},
	ABOVE_SHARED_STEP
);

Then('Home shows with the snackbar {string} and Undo', async (world: World, text: string) => {
	await expect
		.element(main(world).getByRole('heading', { level: 1, name: 'Home', exact: true }))
		.toBeInTheDocument();
	const snackbar = world.screen.getByRole('status');
	await expect.element(snackbar.getByText(text, { exact: true }).first()).toBeVisible();
	await expect.element(snackbar.getByRole('button', { name: 'Undo', exact: true })).toBeVisible();
});

Then('the page of the Cycle Day {string} has no ⋮ menu', async (world: World, name: string) => {
	await expect
		.element(main(world).getByRole('heading', { level: 1, name, exact: true }))
		.toBeInTheDocument();
	expect(
		main(world).getByRole('button', { name: 'More actions', exact: true }).elements()
	).toHaveLength(0);
});
