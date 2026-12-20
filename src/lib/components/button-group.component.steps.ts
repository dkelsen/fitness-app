import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import { wcagBoundaryContrastOnBackground } from '#lib/testing/contrast.js';
import { boxOf } from '#lib/testing/measure.js';
import ButtonGroup from './ButtonGroup.svelte';

interface World {
	screen: RenderResult<typeof ButtonGroup>;
	label: string;
}

const MIN_TARGET_PX = 48;
const MIN_BOUNDARY_CONTRAST = 3;

const group = (world: World) => world.screen.getByRole('group', { name: world.label });
const button = (world: World, name: string) =>
	group(world).getByRole('button', { name, exact: true });
const buttons = (world: World) => group(world).getByRole('button').elements();

const token = (name: string) =>
	getComputedStyle(document.documentElement).getPropertyValue(name).trim();

const colourOfToken = (name: string) => {
	const probe = document.createElement('div');
	probe.style.color = `var(${name})`;
	document.body.append(probe);
	const colour = getComputedStyle(probe).color;
	probe.remove();
	return colour;
};

const cornersOf = (element: Element) => {
	const style = getComputedStyle(element);
	return [
		style.borderTopLeftRadius,
		style.borderTopRightRadius,
		style.borderBottomRightRadius,
		style.borderBottomLeftRadius
	];
};

Given(
	'a {string} button group of {string} and {string}, with {string} pressed',
	async (world: World, label: string, first: string, second: string, pressed: string) => {
		world.label = label;
		world.screen = await render(ButtonGroup, {
			label,
			options: [
				{ value: first, label: first },
				{ value: second, label: second }
			],
			value: pressed
		});
		await expect.element(group(world)).toBeVisible();
	}
);

When('the Owner taps {string} in the button group', async (world: World, name: string) => {
	await button(world, name).click();
});

Then('{string} is the only pressed button in the group', async (world: World, name: string) => {
	await expect.element(button(world, name)).toHaveAttribute('aria-pressed', 'true');
	const pressed = buttons(world).filter((each) => each.getAttribute('aria-pressed') === 'true');
	expect(pressed.map((each) => each.textContent?.trim())).toEqual([name]);
});

Then('{string} is fully round', (world: World, name: string) => {
	const element = button(world, name).element();
	const half = `${boxOf(element).height / 2}px`;
	expect(cornersOf(element)).toEqual([half, half, half, half]);
});

Then('{string} has the shared radius on its inner corners', (world: World, name: string) => {
	const element = button(world, name).element();
	const [, topRight, bottomRight] = cornersOf(element);
	expect([topRight, bottomRight]).toEqual([token('--radius'), token('--radius')]);
});

Then('{string} fills in accent with accent-ink text', (world: World, name: string) => {
	const style = getComputedStyle(button(world, name).element());
	expect(style.backgroundColor).toBe(colourOfToken('--accent'));
	expect(style.color).toBe(colourOfToken('--accent-ink'));
});

Then('each button in the group has a boundary with a contrast of at least 3:1', (world: World) => {
	for (const each of buttons(world)) {
		expect(wcagBoundaryContrastOnBackground(each), each.textContent ?? '').toBeGreaterThanOrEqual(
			MIN_BOUNDARY_CONTRAST
		);
	}
});

Then('the button group is as wide as its surface', (world: World) => {
	const element = group(world).element();
	expect(boxOf(element).width).toBe(boxOf(element.parentElement!).width);
});

Then('each button in the group is at least 48 px high', (world: World) => {
	for (const each of buttons(world)) {
		expect(boxOf(each).height).toBeGreaterThanOrEqual(MIN_TARGET_PX);
	}
});
