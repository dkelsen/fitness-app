import { Then } from 'quickpickle';
import { expect } from 'vitest';
import type { RenderResult } from 'vitest-browser-svelte';
import { colorOf } from '../testing/measure.js';

interface World {
	screen: RenderResult<never>;
}

const DESIGN_MD_DANGER = 'rgb(255, 93, 93)';

const action = (world: World, label: string) =>
	world.screen.getByRole('main').getByRole('button', { name: label, exact: true });

Then(
	'{string} and {string} on the page have the same icon colour',
	async (world: World, first: string, second: string) => {
		await expect.element(action(world, first)).toBeVisible();
		await expect.element(action(world, second)).toBeVisible();
		expect(colorOf(action(world, first).element())).toBe(colorOf(action(world, second).element()));
	}
);

Then('{string} on the page is not danger red', async (world: World, label: string) => {
	await expect.element(action(world, label)).toBeVisible();
	expect(colorOf(action(world, label).element())).not.toBe(DESIGN_MD_DANGER);
});
