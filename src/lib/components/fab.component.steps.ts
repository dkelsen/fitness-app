import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { holdPress, releasePress } from '#lib/testing/press.js';
import Fab from './Fab.svelte';

interface World {
	label: string;
}

const ACCENT = 'rgb(198, 244, 50)';
const ACCENT_INK_AT_10_PERCENT = 'color(srgb 0.054902 0.0588235 0.0666667 / 0.1)';

const fab = (world: World) => page.getByRole('button', { name: world.label, exact: true });
const lookOf = (world: World) => getComputedStyle(fab(world).element());

Given('a FAB {string}', async (world: World, label: string) => {
	world.label = label;
	await render(Fab, { label, onclick: () => {} });
	await expect.element(fab(world)).toBeVisible();
});

When('the Owner holds a press on the FAB', async (world: World) => {
	await holdPress(fab(world));
	await expect.poll(() => fab(world).element().matches(':active')).toBe(true);
});

Then(
	'the FAB shows a 10% accent-ink state layer over its accent background',
	async (world: World) => {
		await expect
			.poll(() => lookOf(world).backgroundImage)
			.toBe(`linear-gradient(${ACCENT_INK_AT_10_PERCENT}, ${ACCENT_INK_AT_10_PERCENT})`);
		expect(lookOf(world).backgroundColor).toBe(ACCENT);
	}
);

Then('no filter changes the colours of the FAB', (world: World) => {
	expect(lookOf(world).filter).toBe('none');
});

Then('the state layer goes when the Owner lets go', async (world: World) => {
	await releasePress();
	await expect.poll(() => lookOf(world).backgroundImage).toBe('none');
	expect(lookOf(world).backgroundColor).toBe(ACCENT);
});
