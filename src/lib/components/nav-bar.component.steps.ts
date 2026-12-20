import { Given, Then, When } from 'quickpickle';
import type { Component } from 'svelte';
import { expect } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import { resetRouter } from '../testing/fake-router.svelte.js';
import AppShell from './AppShell.svelte';
import NavBar from './NavBar.svelte';
import HistoryPage from '../../routes/history/+page.svelte';
import { colorOf } from '#lib/testing/measure.js';

const LIME = 'rgb(198, 244, 50)';

interface World {
	nav: Pick<RenderResult<Component>, 'getByRole'>;
}

Given(
	'the Owner is on {string}, signed out, with no change waiting',
	async (world: World, path: string) => {
		await resetRouter(path);
		world.nav = await render(NavBar);
	}
);

const bar = (world: World) => world.nav.getByRole('navigation', { name: 'Main' });
const destination = (world: World, name: string) =>
	bar(world).getByRole('button', { name: new RegExp(`^${name}`) });
const destinationColor = (world: World, name: string) =>
	colorOf(destination(world, name).element());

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
	expect(destinationColor(world, name)).toBe(LIME);
});

Then(
	'{string}, {string}, {string} and {string} are not in lime',
	(world: World, ...names: string[]) => {
		for (const name of names) {
			expect(destination(world, name).element()).not.toHaveAttribute('aria-current');
			expect(destinationColor(world, name), name).not.toBe(LIME);
		}
	}
);

Then("Settings does not say that changes can't sync", async (world: World) => {
	await expect.element(destination(world, 'Settings')).toBeVisible();
	expect(
		bar(world).getByRole('button', { name: "Settings, changes can't sync" }).elements()
	).toHaveLength(0);
});

const scroller = () => document.getElementById('page-scroll')!;

Given(
	'the Owner is on {string}, scrolled {int} pixels down a long page',
	async (world: World, path: string, top: number) => {
		await resetRouter(path);
		world.nav = await render(HistoryPage as Component, {}, { wrapper: AppShell });
		const filler = document.createElement('div');
		filler.style.height = '3000px';
		world.nav.getByRole('main').element().append(filler);
		scroller().scrollTo(0, top);
		await expect.poll(() => scroller().scrollTop).toBe(top);
	}
);

When('the Owner taps {string} in the navigation bar', async (world: World, name: string) => {
	await destination(world, name).click();
});

Then('the page is scrolled to the top', async () => {
	await expect.poll(() => scroller().scrollTop).toBe(0);
});
