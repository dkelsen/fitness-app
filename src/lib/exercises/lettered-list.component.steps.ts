import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import AllPage from '../../routes/exercises/all/+page.svelte';
import { addToDevice } from '../testing/exercise-screens.js';
import { section } from '../testing/lettered-list-screen.js';
import { openPage, type ListPageWorld } from '../testing/list-page-screen.js';

Given('the Device holds the Exercise {string}', async (_world: unknown, name: string) => {
	await addToDevice(name, 'calves');
});

When('the Owner opens the All Exercises list page', async (world: ListPageWorld) => {
	await openPage(world, AllPage);
});

Then(
	'a screen reader hears {string}, not {string}, for the group of {string}',
	async (_world: unknown, heard: string, sign: string, name: string) => {
		const group = section(heard);
		await expect.element(group.getByText(name, { exact: true })).toBeVisible();
		await expect
			.element(group.getByText(sign, { exact: true }))
			.toHaveAttribute('aria-hidden', 'true');
	}
);

Then('the group {string} lists {string}', async (_world: unknown, letter: string, list: string) => {
	const group = section(letter);
	for (const name of list.split(', ')) {
		await expect.element(group.getByText(name, { exact: true })).toBeVisible();
	}
});
