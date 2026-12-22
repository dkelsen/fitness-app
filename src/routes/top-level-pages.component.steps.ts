import { Given, Then } from 'quickpickle';
import type { Component } from 'svelte';
import { expect } from 'vitest';
import { page } from 'vitest/browser';
import { render, type RenderResult } from 'vitest-browser-svelte';
import AppShell from '#lib/components/AppShell.svelte';
import AddedPage from './exercises/added/+page.svelte';
import AllPage from './exercises/all/+page.svelte';
import ArchivedPage from './exercises/archived/+page.svelte';
import ExercisesPage from './exercises/+page.svelte';
import HistoryPage from './history/+page.svelte';
import HomePage from './+page.svelte';
import ProgramsPage from './programs/+page.svelte';
import SettingsPage from './settings/+page.svelte';

const PAGES: Record<string, Component> = {
	Home: HomePage,
	Programs: ProgramsPage,
	Exercises: ExercisesPage,
	History: HistoryPage,
	Settings: SettingsPage,
	'All Exercises': AllPage,
	Archived: ArchivedPage,
	'Added by you': AddedPage
};

interface World {
	screen: RenderResult<Component, typeof AppShell>;
}

const main = (world: World) => world.screen.getByRole('main');

Given(
	/^the Owner opens the (Home|Programs|Exercises|History|Settings|All Exercises|Archived|Added by you) page$/,
	async (world: World, name: string) => {
		world.screen = await render(PAGES[name], {}, { wrapper: AppShell });
		await expect.element(main(world)).toBeVisible();
	}
);

Then('the page title is {string}', async (world: World, title: string) => {
	await expect
		.element(main(world).getByRole('heading', { level: 1, name: title, exact: true }))
		.toBeVisible();
});

Then('the page has no Back', (world: World) => {
	expect(main(world).getByRole('button', { name: 'Back', exact: true }).elements()).toHaveLength(0);
});

Then('the page shows no {string} label', (world: World, label: string) => {
	expect(main(world).getByText(label, { exact: true }).elements()).toHaveLength(0);
});

Then('the page offers no Start, no {string} and no {string}', (world: World) => {
	for (const name of [/^start$/i, /\+\s*cardio/i, /\+\s*free lift/i]) {
		expect(world.screen.getByRole('button', { name }).elements(), String(name)).toHaveLength(0);
		expect(world.screen.getByRole('link', { name }).elements(), String(name)).toHaveLength(0);
		expect(world.screen.getByText(name).elements(), String(name)).toHaveLength(0);
	}
});

Then('the page shows the big empty-state title {string}', async (world: World, title: string) => {
	const text = main(world).getByText(title, { exact: true });
	await expect.element(text).toBeVisible();
	const style = getComputedStyle(text.element());
	expect([style.fontSize, style.fontWeight, style.lineHeight, style.textTransform]).toEqual([
		'56px',
		'700',
		'53.2px',
		'uppercase'
	]);
});

Then('the page says {string}', async (_world: World, text: string) => {
	await expect.element(page.getByRole('main').getByText(text)).toBeVisible();
});

Then('the page does not say {string}', async (world: World, text: string) => {
	await expect.element(main(world)).toBeVisible();
	expect(main(world).element().textContent).not.toContain(text);
});

Then('the page has no link to Programs', (world: World) => {
	expect(main(world).getByRole('link', { name: 'Programs' }).elements()).toHaveLength(0);
});
