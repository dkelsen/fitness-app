import { Then } from 'quickpickle';
import { expect } from 'vitest';
import type { RenderResult } from 'vitest-browser-svelte';
import { colorOf } from '../testing/measure.js';

interface World {
	screen: RenderResult<never>;
}

// `danger` in DESIGN.md is #ff5d5d.
const DANGER = 'rgb(255, 93, 93)';

const action = (world: World, label: string) =>
	world.screen.getByRole('main').getByRole('button', { name: label, exact: true });

Then('{string} on the page is danger red', async (world: World, label: string) => {
	await expect.element(action(world, label)).toBeVisible();
	expect(colorOf(action(world, label).element())).toBe(DANGER);
});

Then('{string} on the page is not danger red', async (world: World, label: string) => {
	await expect.element(action(world, label)).toBeVisible();
	expect(colorOf(action(world, label).element())).not.toBe(DANGER);
});
