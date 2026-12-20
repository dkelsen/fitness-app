import { Given, Then, When } from 'quickpickle';
import type { Component } from 'svelte';
import { expect, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import {
	openAppFromElsewhere,
	page as router,
	resetRouter
} from '#lib/testing/fake-router.svelte.js';
import { reloadPage } from '#lib/navigation/reload.js';
import ErrorPage from './+error.svelte';
import ProgramsPage from './programs/+page.svelte';

interface Look {
	x: number;
	y: number;
	font: { size: string; weight: string; family: string };
}

interface World {
	programsTitle: Look;
}

const title = (name: string) => page.getByRole('heading', { level: 1, name, exact: true });
const button = (name: string) => page.getByRole('button', { name, exact: true });

async function lookOf(name: string): Promise<Look> {
	await expect.element(title(name)).toBeVisible();
	const heading = title(name).element();
	const box = heading.getBoundingClientRect();
	const style = getComputedStyle(heading);
	return {
		x: box.x,
		y: box.y,
		font: { size: style.fontSize, weight: style.fontWeight, family: style.fontFamily }
	};
}

async function openError(status: number): Promise<void> {
	await resetRouter('/programs/no-such-program');
	router.status = status;
	await render(ErrorPage as Component);
}

Given('the Owner saw the title of the Programs page', async (world: World) => {
	const programs = await render(ProgramsPage as Component);
	world.programsTitle = await lookOf('Programs');
	await programs.unmount();
});

When('the Owner opens a page that ends in error {int}', (_world: World, status: number) =>
	openError(status)
);

Given('the Owner is on a page that ended in error {int}', (_world: World, status: number) =>
	openError(status)
);

Then(
	'the page title is {string}, in the place and font of the Programs title',
	async (world: World, name: string) => {
		expect(await lookOf(name)).toEqual(world.programsTitle);
	}
);

Then('the page offers {string} and {string}', async (_world: World, ...names: string[]) => {
	for (const name of names) await expect.element(button(name)).toBeVisible();
});

Then(
	'the page offers {string} and not {string}',
	async (_world: World, offered: string, missing: string) => {
		await expect.element(button(offered)).toBeVisible();
		expect(button(missing).elements()).toHaveLength(0);
	}
);

Then('the page does not show {string}', async (_world: World, name: string) => {
	await expect.element(page.getByRole('main')).toBeVisible();
	expect(title(name).elements()).toHaveLength(0);
});

vi.mock('#lib/navigation/reload.js', { spy: true });

When('the Owner presses Try again', async () => {
	vi.mocked(reloadPage)
		.mockReset()
		.mockImplementation(() => {});
	await button('Try again').click();
});

Then('the browser loads the same page again', () => {
	expect(reloadPage).toHaveBeenCalledOnce();
	expect(router.url.pathname).toBe('/programs/no-such-program');
});

Given(
	'the Owner came from elsewhere and opened the app at {string}, which ends in error {int}',
	async (_world: World, path: string, status: number) => {
		await openAppFromElsewhere(path);
		router.status = status;
		await render(ErrorPage as Component);
	}
);

When('the Owner presses Go to Home', async () => {
	await button('Go to Home').click();
	await expect.poll(() => router.url.pathname).toBe('/');
});
