import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { page } from '#lib/testing/fake-router.svelte.js';
import { back } from '#lib/navigation/browser-history.js';
import {
	givenProgramOnDevice,
	givenTrainableProgram,
	openPage,
	startCycleOf,
	type TrainingScreen
} from '#lib/testing/training-screen.js';

type World = TrainingScreen & { startedDay: string };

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

const cardOf = (world: World, name: string) =>
	main(world).getByRole('listitem').filter({ hasText: 'Next' }).filter({ hasText: name });

const heading = (world: World, name: string) =>
	main(world).getByRole('heading', { level: 1, name, exact: true });

Given('a running Cycle with {string} next', async (_world: World, name: string) => {
	const days = [name, ...['Push', 'Pull', 'Legs'].filter((day) => day !== name)];
	await startCycleOf(await givenProgramOnDevice('Push Pull Legs', days));
});

When('the Owner taps Start on the card of {string}', async (world: World, name: string) => {
	await openPage(world, '/');
	await cardOf(world, name).getByRole('link', { name: 'Start', exact: true }).click();
	world.startedDay = name;
});

When('the Owner opens Home', async (world: World) => {
	await openPage(world, '/');
});

Then(
	'Home shows {string} and the button {string}',
	async (world: World, title: string, name: string) => {
		await expect.element(main(world).getByText(title, { exact: true })).toBeVisible();
		await expect.element(button(world, name)).toBeVisible();
	}
);

Then('Home shows', async (world: World) => {
	await expect.element(world.screen.getByRole('dialog')).not.toBeInTheDocument();
	await expect
		.element(main(world).getByRole('heading', { level: 1, name: 'Home', exact: true }))
		.toBeInTheDocument();
	await expect.element(button(world, 'New Program')).toBeVisible();
});

Then('the logging page of {string} opens', async (world: World, name: string) => {
	await expect.element(heading(world, name)).toBeVisible();
	expect(page.url.pathname).toBe('/logging');
});

Then(
	'after Back, a tap on the rest of that card opens the Cycle Day page',
	async (world: World) => {
		await back();
		const card = cardOf(world, world.startedDay);
		await card.getByText(world.startedDay, { exact: true }).click();
		await expect.element(heading(world, world.startedDay)).toBeVisible();
		expect(page.url.pathname).toBe('/cycle-day');
	}
);
