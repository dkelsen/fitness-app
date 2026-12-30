import { Given, Then } from 'quickpickle';
import type { Component } from 'svelte';
import { expect } from 'vitest';
import { page } from 'vitest/browser';
import type { RenderResult } from 'vitest-browser-svelte';
import type AppShell from '#lib/components/AppShell.svelte';
import { openShellPageNamed } from '#lib/testing/top-level-pages-screen.js';

interface World {
	screen: RenderResult<Component, typeof AppShell>;
}

const main = (world: World) => world.screen.getByRole('main');

Given(
	/^the Owner opens the (Home|Programs|Exercises|History|Settings|All Exercises|Archived|Added by you) page$/,
	async (world: World, name: string) => {
		world.screen = await openShellPageNamed(name);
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

Then('the page offers no Start, no {string} and no {string}', (world: World) => {
	for (const name of [/^start$/i, /\+\s*cardio/i, /\+\s*free lift/i]) {
		expect(world.screen.getByRole('button', { name }).elements(), String(name)).toHaveLength(0);
		expect(world.screen.getByRole('link', { name }).elements(), String(name)).toHaveLength(0);
		expect(world.screen.getByText(name).elements(), String(name)).toHaveLength(0);
	}
});

Then('the page shows the empty card {string}', async (world: World, title: string) => {
	await expect.element(main(world).getByText(title, { exact: true })).toBeVisible();
});

Then('the page reports {string}', async (world: World, title: string) => {
	await expect.element(main(world).getByText(title, { exact: true })).toBeVisible();
});

Then('the page says {string}', async (_world: World, text: string) => {
	await expect.element(page.getByRole('main').getByText(text)).toBeVisible();
});

Then('the page does not say {string}', async (world: World, text: string) => {
	await expect.element(main(world)).toBeVisible();
	expect(main(world).element().textContent).not.toContain(text);
});
