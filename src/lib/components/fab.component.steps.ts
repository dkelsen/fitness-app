import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { expectStateLayerOverFill, holdPress, releasePress } from '#lib/testing/press.js';
import Fab from './Fab.svelte';

interface World {
	label: string;
}

const ACCENT = 'rgb(198, 244, 50)';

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

When('the Owner lets go of the FAB', async () => {
	await releasePress();
});

Then('the FAB shows a state layer over its accent background', async (world: World) => {
	await expectStateLayerOverFill(fab(world).element());
	expect(lookOf(world).backgroundColor).toBe(ACCENT);
});

Then('no filter changes the colours of the FAB', (world: World) => {
	expect(lookOf(world).filter).toBe('none');
});

Then('the FAB shows only its accent background', async (world: World) => {
	await expect.poll(() => lookOf(world).backgroundImage).toBe('none');
	expect(lookOf(world).backgroundColor).toBe(ACCENT);
});
