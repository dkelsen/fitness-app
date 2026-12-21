import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { page } from 'vitest/browser';
import { collapse } from './motion.js';

interface World {
	frames: string[];
}

Given('the device asks for reduced motion', () => {
	expect(matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);
});

When('a row leaves the list', (world: World) => {
	const row = document.createElement('div');
	row.style.height = '56px';
	document.body.append(row);
	const motion = collapse(row);
	world.frames = [0, 0.5, 1].map((t) =>
		'css' in motion && motion.css ? motion.css(t, 1 - t) : ''
	);
	row.remove();
});

Then('the row only fades', (world: World) => {
	expect(world.frames.join(';')).toContain('opacity');
	expect(world.frames.join(';')).not.toMatch(/height|padding|margin/);
});

Then('the {string} sheet does not play its entry again', async (_world: World, name: string) => {
	const dialog = page.getByRole('dialog', { name, exact: true });
	await expect.element(dialog).toBeVisible();
	expect(getComputedStyle(dialog.element()).animationName).toBe('none');
});
