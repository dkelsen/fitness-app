import { Given, Then, When } from 'quickpickle';
import type { Component } from 'svelte';
import { expect, vi } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import { deviceExercises } from '#lib/device-store.js';
import InAppShell from '../testing/InAppShell.svelte';
import AddedPage from '../../routes/exercises/added/+page.svelte';
import ArchivedPage from '../../routes/exercises/archived/+page.svelte';
import ExercisesPage from '../../routes/exercises/+page.svelte';

interface World {
	search: RenderResult<typeof InAppShell>;
	bar: DOMRect;
	firstGroup: DOMRect;
	aliases: Record<string, string>;
}

const HINT = 'Search Exercises';
const searchBar = (world: World) => world.search.getByRole('button', { name: HINT, exact: true });
const searchView = (world: World) => world.search.getByRole('dialog', { name: HINT, exact: true });
const searchField = (world: World) => searchView(world).getByRole('searchbox', { name: HINT });

async function openPage(world: World, screen: Component) {
	world.search = await render(InAppShell, { screen });
	await expect.element(searchBar(world)).toBeVisible();
}

async function searchFor(world: World, text: string) {
	await searchBar(world).click();
	await searchField(world).fill(text);
}

const shownName = (world: World, name: string) => world.aliases?.[name] ?? name;

Given('the Owner is on the Exercises page', async (world: World) => {
	await openPage(world, ExercisesPage);
	const chest = world.search.getByRole('link', { name: /^Chest/ });
	await expect.element(chest).toBeVisible();
	world.firstGroup = chest.element().getBoundingClientRect();
	world.bar = searchBar(world).element().getBoundingClientRect();
});

Given(
	'the Owner is on the Exercises page, searching for {string}',
	async (world: World, text: string) => {
		await openPage(world, ExercisesPage);
		await searchFor(world, text);
		await expect.element(searchView(world).getByRole('status')).toBeVisible();
	}
);

Given('the Owner is on the Archived page', async (world: World) => {
	await openPage(world, ArchivedPage);
});

Given(
	'the Owner added {string} and is on the Added by you page',
	async (world: World, name: string) => {
		const alias = `${name} ${crypto.randomUUID().slice(0, 8)}`;
		world.aliases = { [name]: alias };
		const added = await (
			await deviceExercises()
		).add({ name: alias, primaryMuscle: 'biceps', secondaryMuscles: [], timed: false });
		if (!added.ok) throw new Error(added.problem);
		await openPage(world, AddedPage);
	}
);

When('the Owner taps the search bar', async (world: World) => {
	await searchBar(world).click();
});

When('the Owner clears the search with ✕', async (world: World) => {
	await searchView(world).getByRole('button', { name: 'Clear search' }).click();
});

Given('the Owner taps {string}', async (world: World, label: string) => {
	await world.search.getByRole('button', { name: label, exact: true }).click();
});

Then(
	'the search bar sat above {string}, at least {int} px tall',
	(world: World, _link: string, height: number) => {
		expect(world.bar.y).toBeLessThan(world.firstGroup.y);
		expect(world.bar.height).toBeGreaterThanOrEqual(height);
	}
);

Then('search fills the screen', async (world: World) => {
	await expect.element(searchView(world)).toBeVisible();
	const view = searchView(world).element().getBoundingClientRect();
	expect({ x: view.x, y: view.y, width: view.width, height: view.height }).toEqual({
		x: 0,
		y: 0,
		width: innerWidth,
		height: innerHeight
	});
});

Then('the search field has the focus and the hint {string}', async (world: World, hint: string) => {
	await expect.element(searchField(world)).toHaveFocus();
	await expect.element(searchField(world)).toHaveAttribute('placeholder', hint);
});

Then('the search shows {string}', async (world: World, name: string) => {
	await expect
		.element(searchView(world).getByRole('link', { name: new RegExp(`^${name}`) }))
		.toBeVisible();
});

Then('the search field is empty and has the focus', async (world: World) => {
	await expect.element(searchField(world)).toHaveValue('');
	await expect.element(searchField(world)).toHaveFocus();
});

Then('the search offers no ✕', async (world: World) => {
	await expect.element(searchField(world)).toBeVisible();
	expect(searchView(world).getByRole('button', { name: 'Clear search' }).elements()).toEqual([]);
});

Then('the search does not say {string}', async (world: World, text: string) => {
	await expect.element(searchView(world).getByRole('status')).toBeVisible();
	expect(searchView(world).getByText(text).elements()).toEqual([]);
});

Then(
	'the {string} sheet opens with the name {string}',
	async (world: World, sheet: string, name: string) => {
		await expect
			.element(
				world.search.getByRole('dialog', { name: sheet }).getByRole('textbox', { name: 'Name' })
			)
			.toHaveValue(name);
	}
);

Then('{string} shows {string}', async (world: World, part: string, name: string) => {
	await expect
		.element(
			world.search
				.getByRole('region', { name: part, exact: true })
				.getByRole('link', { name: new RegExp(`^${shownName(world, name)}`) })
		)
		.toBeVisible();
});

Then('the search says how many it found', async (world: World) => {
	await vi.waitFor(() =>
		expect(searchView(world).getByRole('status').element().textContent?.trim()).toMatch(
			/^\d+ found$/
		)
	);
});

When('the Owner goes Back', () => {
	history.back();
});

When('the Owner taps Back in the search', async (world: World) => {
	await searchView(world).getByRole('button', { name: 'Back', exact: true }).click();
});

Then('the search bar has the focus', async (world: World) => {
	await expect.element(searchBar(world)).toHaveFocus();
});

Then('the search opens again with an empty field', async (world: World) => {
	await searchBar(world).click();
	await expect.element(searchField(world)).toHaveValue('');
});

Then('the {string} sheet is closed', async (world: World, sheet: string) => {
	await expect.element(world.search.getByRole('dialog', { name: sheet })).not.toBeInTheDocument();
});
