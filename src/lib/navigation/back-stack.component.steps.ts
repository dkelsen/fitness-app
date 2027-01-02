import { Given, Then, When } from 'quickpickle';
import type { Component } from 'svelte';
import { expect } from 'vitest';
import { page } from 'vitest/browser';
import { render, type RenderResult } from 'vitest-browser-svelte';
import AppShell from '#lib/components/AppShell.svelte';
import {
	back,
	goto,
	hasLeftTheApp,
	navigations,
	openAppFromElsewhere,
	page as router,
	resetRouter
} from '#lib/testing/fake-router.svelte.js';
import RoutedPages from '#lib/testing/RoutedPages.svelte';
import HomePage from '../../routes/+page.svelte';
import ExercisesPage from '../../routes/exercises/+page.svelte';
import ProgressPage from '../../routes/progress/+page.svelte';
import ProgramsPage from '../../routes/programs/+page.svelte';
import SettingsPage from '../../routes/settings/+page.svelte';
import AllPage from '../../routes/exercises/all/+page.svelte';
import ArchivedPage from '../../routes/exercises/archived/+page.svelte';
import GroupPage from '../../routes/exercises/[group=muscleGroup]/+page.svelte';
import { openNewExercisePageFrom, tapPageBack } from '#lib/testing/back-stack-screen.js';

const SUB_PAGES: Record<string, { screen: Component; params?: Record<string, string> }> = {
	'All Exercises': { screen: AllPage },
	Archived: { screen: ArchivedPage },
	Legs: { screen: GroupPage, params: { group: 'legs' } }
};

const TOP_PAGES: Record<string, Component> = {
	'/': HomePage,
	'/programs': ProgramsPage,
	'/exercises': ExercisesPage,
	'/progress': ProgressPage,
	'/settings': SettingsPage
};

interface World {
	nav: Pick<RenderResult<Component>, 'getByRole'>;
}

const settled = () => new Promise((resolve) => setTimeout(resolve));

const destination = (world: World, name: string) =>
	world.nav
		.getByRole('navigation', { name: 'Main' })
		.getByRole('button', { name: new RegExp(`^${name}`) });

async function pick(world: World, name: string) {
	await destination(world, name).click();
	await expect.element(destination(world, name)).toHaveAttribute('aria-current', 'page');
	await settled();
}

Given(
	'the Owner came from elsewhere and opened the app at {string}',
	async (world: World, path: string) => {
		await openAppFromElsewhere(path);
		world.nav = await render(RoutedPages, { pages: TOP_PAGES }, { wrapper: AppShell });
	}
);

Given(
	'the Owner picked {string} and went to {string}',
	async (world: World, name: string, path: string) => {
		await pick(world, name);
		await goto(path);
	}
);

const addDialog = () => page.getByRole('dialog', { name: 'Add Exercise', exact: true });

async function startAdding(world: World) {
	await world.nav.getByRole('button', { name: 'Add Exercise', exact: true }).click();
	await expect.element(addDialog()).toBeVisible();
}

Given('the Owner is adding an Exercise', startAdding);

Given(
	'the Owner went to {string}, started to add an Exercise and stopped',
	async (world: World, name: string) => {
		await pick(world, name);
		await startAdding(world);
		await addDialog().getByRole('button', { name: 'Close', exact: true }).click();
		await expect.element(addDialog()).not.toBeInTheDocument();
		await settled();
	}
);

When('the Owner picks {string} in the navigation bar', (world: World, name: string) =>
	pick(world, name)
);

Then('the app is on {string}', (_world: World, path: string) => {
	expect(hasLeftTheApp()).toBe(false);
	expect(router.url.pathname).toBe(path);
	expect(router.state.sheets ?? []).toEqual([]);
});

Then('after Back again the Owner has left the app', async () => {
	await back();
	expect(hasLeftTheApp()).toBe(true);
});

Then('the app loaded {string} only once', (_world: World, path: string) => {
	expect(navigations.filter((loaded) => loaded === path)).toHaveLength(1);
});

Given(
	'the Owner went from {string} to the {string} page at {string}',
	async (_world: World, from: string, title: string, path: string) => {
		const { screen, params = {} } = SUB_PAGES[title];
		await resetRouter(from);
		await goto(path);
		router.params = params;
		await render(screen, {}, { wrapper: AppShell });
		await expect
			.element(page.getByRole('heading', { level: 1, name: title, exact: true }))
			.toBeInTheDocument();
	}
);

Given(
	'the Owner went from the {string} group at {string} to the page of a new Exercise',
	async (_world: World, _title: string, from: string) => {
		await openNewExercisePageFrom(from);
	}
);

When("the Owner uses the page's own Back button", tapPageBack);

Then(
	'the {string} page shows, and the {string} page is gone',
	async (_world: World, shown: string, gone: string) => {
		const title = (name: string) => page.getByRole('heading', { level: 1, name, exact: true });
		await expect.element(title(shown)).toBeVisible();
		expect(title(gone).elements()).toHaveLength(0);
	}
);

Then('the {string} page shows', async (_world: World, title: string) => {
	await expect
		.element(page.getByRole('heading', { level: 1, name: title, exact: true }))
		.toBeVisible();
});
