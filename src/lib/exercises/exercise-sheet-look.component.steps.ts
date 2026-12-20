import { Then, When } from 'quickpickle';
import { expect } from 'vitest';
import type { RenderResult } from 'vitest-browser-svelte';
import { wcagTextContrastOnBackground } from '../testing/contrast.js';
import type ExerciseDialog from './ExerciseDialog.svelte';

interface World {
	screen: RenderResult<typeof ExerciseDialog>;
}

const loggedAs = (world: World, option: string) =>
	world.screen
		.getByRole('group', { name: 'Logged as' })
		.getByRole('button', { name: option, exact: true });

const shapeOf = (element: Element) => {
	const style = getComputedStyle(element);
	return [
		style.borderTopLeftRadius,
		style.borderTopRightRadius,
		style.borderBottomRightRadius,
		style.borderBottomLeftRadius
	].join(' ');
};

Then(
	'the secondary Muscles show {string} with a contrast of at least 4.5:1',
	async (world: World, text: string) => {
		const button = world.screen.getByRole('button', { name: /^Secondary muscle/ });
		await expect.element(button).toBeVisible();
		const value = [...button.element().querySelectorAll('span')].find(
			(span) => span.textContent?.trim() === `${text} ›`
		);
		expect(value, `"${text} ›" in the button`).toBeDefined();
		expect(wcagTextContrastOnBackground(value!)).toBeGreaterThanOrEqual(4.5);
	}
);

When('the Owner taps {string} in Logged as', async (world: World, option: string) => {
	await loggedAs(world, option).click();
});

Then(
	'{string} is pressed, with a different shape from {string}',
	async (world: World, pressed: string, other: string) => {
		await expect.element(loggedAs(world, pressed)).toHaveAttribute('aria-pressed', 'true');
		await expect.element(loggedAs(world, other)).toHaveAttribute('aria-pressed', 'false');
		expect(shapeOf(loggedAs(world, pressed).element())).not.toBe(
			shapeOf(loggedAs(world, other).element())
		);
	}
);
