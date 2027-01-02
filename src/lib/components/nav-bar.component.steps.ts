import { Given, Then, When } from 'quickpickle';
import type { Component } from 'svelte';
import { expect } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { resetRouter } from '../testing/fake-router.svelte.js';
import AppShell from './AppShell.svelte';
import ProgressPage from '../../routes/progress/+page.svelte';
import {
	destination,
	expectCurrent,
	expectDestinations,
	expectNoSyncProblem,
	expectNotCurrent,
	showNavBar,
	type NavBarWorld
} from '#lib/testing/nav-bar-screen.js';

type World = NavBarWorld;

Given(
	'the Owner is on {string}, signed out, with no change waiting',
	(world: World, path: string) => showNavBar(world, path)
);

Then(
	'the navigation bar shows {string}, {string}, {string}, {string} and {string}',
	(world: World, ...names: string[]) => expectDestinations(world, names)
);

Then('{string} is marked as where the Owner is', (world: World, name: string) =>
	expectCurrent(world, name)
);

Then(
	'{string}, {string}, {string} and {string} are not marked',
	(world: World, ...names: string[]) => {
		for (const name of names) expectNotCurrent(world, name);
	}
);

Then("Settings does not say that changes can't sync", (world: World) => expectNoSyncProblem(world));

const scroller = () => document.getElementById('page-scroll')!;

Given(
	'the Owner is on {string}, scrolled {int} pixels down a long page',
	async (world: World, path: string, top: number) => {
		await resetRouter(path);
		world.nav = await render(ProgressPage as Component, {}, { wrapper: AppShell });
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
