import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import {
	givenProgramOnDevice,
	givenTrainableProgram,
	openPage,
	type TrainingScreen as World
} from '#lib/testing/training-screen.js';

const main = (world: World) => world.screen.getByRole('main');
const button = (world: World, name: string) =>
	main(world).getByRole('button', { name, exact: true });

Given('the Program {string} and no Cycle', async (_world: World, name: string) => {
	await givenTrainableProgram(name);
});

Given('no Program that can start a Cycle', async () => {
	await givenProgramOnDevice('Push Pull Legs');
});

Given(
	'no Program that can start a Cycle, and the Owner tapped {string} on Home',
	async (world: World, name: string) => {
		await givenProgramOnDevice('Push Pull Legs');
		await openPage(world, '/');
		await button(world, name).click();
		await expect.element(world.screen.getByRole('dialog', { name, exact: true })).toBeVisible();
	}
);

When('the Owner opens Home', async (world: World) => {
	await openPage(world, '/');
});

Then(
	'Home shows {string} and the button {string}',
	async (world: World, title: string, name: string) => {
		await expect.element(main(world).getByText(title, { exact: true })).toBeVisible();
		await expect.element(button(world, name)).toBeVisible();
		expect(main(world).getByRole('button').elements()).toHaveLength(1);
	}
);

Then('Home shows', async (world: World) => {
	await expect.element(world.screen.getByRole('dialog')).not.toBeInTheDocument();
	await expect
		.element(main(world).getByRole('heading', { level: 1, name: 'Home', exact: true }))
		.toBeInTheDocument();
	await expect.element(button(world, 'New Program')).toBeVisible();
});
