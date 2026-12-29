import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { page as browser } from 'vitest/browser';
import { page } from '#lib/testing/fake-router.svelte.js';
import {
	chooseInMenu,
	givenPushInProgress,
	openCycleDayPage,
	openPage,
	type TrainingScreen as World
} from '#lib/testing/training-screen.js';

const DAYS = ['Push', 'Pull', 'Legs'];

const main = (world: World) => world.screen.getByRole('main');

const openDay = (world: World, name: string) => openCycleDayPage(world, 1, DAYS.indexOf(name) + 1);

const ofProgram = (name: string) => `More actions for ${name}`;

Given('the Lifting Session "Push" in progress in a Cycle of "Push Pull Legs"', givenPushInProgress);

When('the Owner taps {string} for {string}', async (world: World, item: string, name: string) => {
	await openPage(world, '/programs');
	await chooseInMenu(world, ofProgram(name), item);
});

When(
	'the Owner taps Start on the Cycle Day page of {string}',
	async (world: World, name: string) => {
		await openDay(world, name);
		await main(world).getByRole('link', { name: 'Start', exact: true }).click();
	}
);

When(
	'the Owner taps {string} on the done {string}',
	async (world: World, item: string, name: string) => {
		await openDay(world, name);
		await chooseInMenu(world, 'More actions', item);
	}
);

When('the Owner archives {string} on the Programs page', async (world: World, name: string) => {
	await openPage(world, '/programs');
	await chooseInMenu(world, ofProgram(name), 'Archive');
});

Then(
	'{string} opens the logging page of {string}',
	async (world: World, label: string, name: string) => {
		await browser.getByRole('button', { name: label, exact: true }).click();
		await expect
			.element(main(world).getByRole('heading', { level: 1, name, exact: true }))
			.toBeVisible();
		expect(page.url.pathname).toBe('/logging');
	}
);
