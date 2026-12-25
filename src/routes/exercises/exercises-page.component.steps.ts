import { Given, Then, When } from 'quickpickle';
import type { Component } from 'svelte';
import { expect } from 'vitest';
import type { RenderResult } from 'vitest-browser-svelte';
import type AppShell from '#lib/components/AppShell.svelte';
import { deviceExercises, deviceStore } from '#lib/device-store.js';
import { EXERCISE } from '#lib/exercises/exercises.js';
import { addToDevice } from '#lib/testing/exercise-screens.js';
import { boxOf, colorOf, middleOf } from '#lib/testing/measure.js';
import { motionsStarted } from '#lib/testing/motion-recorder.js';
import { expectNoBrowserPressLook, expectStateLayer, holdPress } from '#lib/testing/press.js';

interface World {
	screen: RenderResult<Component, typeof AppShell>;
	hint: DOMRect;
}

const main = (world: World) => world.screen.getByRole('main');
const topAppBar = (world: World) => main(world).element().querySelector('header')!;
const content = (world: World) => topAppBar(world).parentElement!.lastElementChild!;
const searchBar = (world: World) =>
	world.screen.getByRole('button', { name: 'Search Exercises', exact: true });
const searchField = (world: World) =>
	world.screen
		.getByRole('dialog', { name: 'Search Exercises', exact: true })
		.getByRole('searchbox', { name: 'Search Exercises', exact: true });

Then('the page shows how many Exercises there are', async (world: World) => {
	await expect.element(main(world).getByText(/^\d+ Exercises?$/)).toBeVisible();
});

Then(
	'{string} is a link at least {int} pixels tall',
	async (world: World, name: string, pixels: number) => {
		const link = main(world).getByRole('link', { name: new RegExp(`^${name}`) });
		await expect.element(link).toBeVisible();
		expect(boxOf(link.element()).height).toBeGreaterThanOrEqual(pixels);
	}
);

Then('the search bar says {string}', async (world: World, hint: string) => {
	await expect.element(searchBar(world)).toBeVisible();
	expect(searchBar(world).element().textContent?.trim()).toBe(hint);
});

Then(
	'the search bar is in the top app bar, 56 pixels tall and 24 pixels from the top and the sides',
	async (world: World) => {
		await expect.element(searchBar(world)).toBeVisible();
		expect(topAppBar(world).contains(searchBar(world).element())).toBe(true);
		const pill = boxOf(searchBar(world).element());
		expect(pill.height).toBe(56);
		expect(pill.y).toBe(24);
		expect(pill.x).toBe(24);
		expect(document.documentElement.clientWidth - (pill.x + pill.width)).toBe(24);
	}
);

Then('the title {string} is there only for screen readers', async (world: World, title: string) => {
	const heading = main(world).getByRole('heading', { level: 1, name: title });
	await expect.element(heading).toBeInTheDocument();
	expect(boxOf(heading.element()).width).toBeLessThanOrEqual(1);
});

Then('the content starts 24 pixels under the search bar, in line with it', async (world: World) => {
	await expect.element(main(world).getByText(/^\d+ Exercises?$/)).toBeVisible();
	const pill = boxOf(searchBar(world).element());
	expect(boxOf(content(world)).y).toBeGreaterThanOrEqual(pill.y + pill.height + 24);
	expect(boxOf(content(world).firstElementChild!).x).toBe(pill.x);
});

When('the Owner taps the search bar', async (world: World) => {
	const hint = searchBar(world).element().querySelector('span')!;
	world.hint = boxOf(hint);
	await searchBar(world).click();
});

Then(
	'the search field has the focus, in the place of the hint, with no outline',
	async (world: World) => {
		const hint = world.hint;
		await expect.element(searchField(world)).toHaveFocus();
		const field = searchField(world).element();
		const box = boxOf(field);
		expect(Math.abs(box.x - hint.x)).toBeLessThanOrEqual(1);
		expect(Math.abs(middleOf(box) - middleOf(hint))).toBeLessThanOrEqual(1);
		expect(getComputedStyle(field).outlineStyle).toBe('none');
	}
);

Then('the top app bar has no search bar', async (world: World) => {
	await expect.element(searchBar(world)).toBeVisible();
	expect(topAppBar(world).contains(searchBar(world).element())).toBe(false);
});

Given('the Device holds no Exercises', async () => {
	const library = await deviceExercises();
	const store = await deviceStore();
	for (const exercise of await library.list()) await store.remove(EXERCISE.name, exercise.id);
	expect(await library.list()).toEqual([]);
});

Given('the Device holds the Archived Exercise {string}', async (_world: World, name: string) => {
	const id = await addToDevice(name, 'quads');
	await (await deviceStore()).write(EXERCISE.name, id, { archived: true });
});

Then('the page offers no search bar', async (world: World) => {
	await expect.element(main(world)).toBeVisible();
	expect(searchBar(world).elements()).toHaveLength(0);
});

Then('the page offers no {string}', async (world: World, name: string) => {
	await expect.element(main(world)).toBeVisible();
	expect(world.screen.getByRole('button', { name, exact: true }).elements()).toHaveLength(0);
});

const hubLink = (world: World, name: string) =>
	main(world).getByRole('link', { name: new RegExp(`^${name}`) });

When(
	'the Owner holds a press on the {string} link',
	async (world: World & { press: Promise<void> }, name: string) => {
		await expect.element(hubLink(world, name)).toBeVisible();
		world.press = holdPress(hubLink(world, name));
	}
);

Then(
	'the {string} link shows a state layer of its text colour at 10% while it is pressed',
	async (world: World & { press: Promise<void> }, name: string) => {
		await expectStateLayer(hubLink(world, name).element(), world.press);
	}
);

Then(
	'the {string} link shows no browser tap highlight or text selection',
	(world: World, name: string) => {
		expectNoBrowserPressLook(hubLink(world, name).element());
	}
);

Then(
	'search grows on the spatial curve and changes colour on the effects curve, apart',
	async () => {
		const motions = () =>
			motionsStarted(({ target }) =>
				target.matches('[role=dialog][aria-label="Search Exercises"]')
			).map(({ props, easing, ms }) => ({ props, easing, ms }));
		await expect.poll(motions).toContainEqual({
			props: ['clipPath'],
			easing: 'cubic-bezier(0.27, 1.06, 0.18, 1)',
			ms: 350
		});
		await expect.poll(motions).toContainEqual({
			props: ['backgroundColor'],
			easing: 'cubic-bezier(0.34, 0.8, 0.34, 1)',
			ms: 200
		});
	}
);

const tokenColour = (token: string) => {
	const probe = document.createElement('span');
	probe.style.color = `var(${token})`;
	document.body.append(probe);
	const colour = colorOf(probe);
	probe.remove();
	return colour;
};

Then(
	'the page shows its count as a muted lead line that reads "n Exercises"',
	async (world: World) => {
		const count = main(world).getByText(/^\d+ Exercises?$/);
		await expect.element(count).toBeVisible();
		const line = count.element() as HTMLElement;
		expect(line.innerText).toMatch(/^\d+ Exercises?$/);
		expect(colorOf(line)).toBe(tokenColour('--muted'));
		expect(getComputedStyle(line).fontFamily).toBe(
			getComputedStyle(main(world).element()).fontFamily
		);
	}
);

Then(
	'the {string} link has the text colour of the {string} link',
	async (world: World, name: string, other: string) => {
		await expect.element(hubLink(world, name)).toBeVisible();
		expect(colorOf(hubLink(world, name).element())).toBe(colorOf(hubLink(world, other).element()));
	}
);
