import { After, Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import { page as router } from '../testing/fake-router.svelte.js';
import NavBar from './NavBar.svelte';

const LIME = 'rgb(198, 244, 50)';

interface World {
	nav: RenderResult<typeof NavBar>;
	urlBefore?: URL;
}

After((world: World) => {
	if (world.urlBefore) router.url = world.urlBefore;
});

Given(
	'the Owner is on {string}, signed out, with no change waiting',
	async (world: World, path: string) => {
		world.urlBefore = router.url;
		router.url = new URL(path, location.origin);
		world.nav = await render(NavBar);
	}
);

const bar = (world: World) => world.nav.getByRole('navigation', { name: 'Main' });
const destination = (world: World, name: string) =>
	bar(world).getByRole('button', { name: new RegExp(`^${name}`) });
const colorOf = (world: World, name: string) =>
	getComputedStyle(destination(world, name).element()).color;

Then(
	'the navigation bar shows {string}, {string}, {string}, {string} and {string}',
	async (world: World, ...names: string[]) => {
		await expect.element(bar(world)).toBeVisible();
		expect(
			bar(world)
				.getByRole('button')
				.elements()
				.map((button) => button.textContent?.trim())
		).toEqual(names);
	}
);

Then('{string} is the current destination, in lime', async (world: World, name: string) => {
	await expect.element(destination(world, name)).toHaveAttribute('aria-current', 'page');
	expect(colorOf(world, name)).toBe(LIME);
});

Then(
	'{string}, {string}, {string} and {string} are not in lime',
	(world: World, ...names: string[]) => {
		for (const name of names) {
			expect(destination(world, name).element()).not.toHaveAttribute('aria-current');
			expect(colorOf(world, name), name).not.toBe(LIME);
		}
	}
);

Then("Settings does not say that changes can't sync", async (world: World) => {
	await expect.element(destination(world, 'Settings')).toBeVisible();
	expect(
		bar(world).getByRole('button', { name: "Settings, changes can't sync" }).elements()
	).toHaveLength(0);
});
