import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import {
	WCAG_MIN_BOUNDARY_CONTRAST,
	wcagBoundaryContrastOnBackground
} from '#lib/testing/contrast.js';
import { boxOf } from '#lib/testing/measure.js';
import { holdPress, releasePress } from '#lib/testing/press.js';
import ButtonGroup from './ButtonGroup.svelte';

interface World {
	screen: RenderResult<typeof ButtonGroup>;
	label: string;
	press?: Promise<void>;
}

const MIN_TARGET_PX = 48;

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

const labelBox = (element: Element) => {
	const text = [...element.childNodes].find(
		(node) => node.textContent?.trim() && !(node instanceof SVGElement)
	)!;
	const range = document.createRange();
	range.selectNodeContents(text);
	return range.getBoundingClientRect();
};

Then(
	'{string} shows a check mark before its label, and {string} none',
	async (world: World, pressed: string, other: string) => {
		const element = button(world, pressed).element();
		await expect.poll(() => element.querySelector('svg')).not.toBeNull();
		const check = boxOf(element.querySelector('svg')!);
		expect(check.width, 'check mark width').toBeGreaterThan(0);
		expect(check.right, 'check mark before the label').toBeLessThanOrEqual(labelBox(element).left);
		expect(button(world, other).element().querySelector('svg')).toBeNull();
	}
);

Then(
	'{string} has the shared radius on its outer corners and square inner corners',
	(world: World, name: string) => {
		const element = button(world, name).element();
		const first = element === buttons(world)[0];
		const radius = token('--radius');
		const outer = first ? [radius, '0px', '0px', radius] : ['0px', radius, radius, '0px'];
		expect(cornersOf(element)).toEqual(outer);
	}
);

Then('{string} fills in accent with accent-ink text', (world: World, name: string) => {
	const style = getComputedStyle(button(world, name).element());
	expect(style.backgroundColor).toBe(colourOfToken('--accent'));
	expect(style.color).toBe(colourOfToken('--accent-ink'));
});

Then('each button in the group has a boundary with a contrast of at least 3:1', (world: World) => {
	for (const each of buttons(world)) {
		expect(wcagBoundaryContrastOnBackground(each), each.textContent ?? '').toBeGreaterThanOrEqual(
			WCAG_MIN_BOUNDARY_CONTRAST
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

Then('each button label in the group is 16 px at weight 500', (world: World) => {
	for (const each of buttons(world)) {
		const style = getComputedStyle(each);
		expect([style.fontSize, style.fontWeight], each.textContent ?? '').toEqual(['16px', '500']);
	}
});

When('the Owner holds a press on {string}', (world: World, name: string) => {
	world.press = holdPress(button(world, name));
});

const stateLayerOf = (element: Element) =>
	(['::before', '::after'] as const)
		.map((pseudo) => getComputedStyle(element, pseudo))
		.find((style) => style.content !== 'none' && style.content !== 'normal');

Then(
	'{string} shows a state layer at about 10% opacity in its own shape, with no motion',
	async (world: World, name: string) => {
		const element = button(world, name).element();
		await world.press;
		await expect.poll(() => stateLayerOf(element)?.opacity).toBe('0.1');
		const layer = stateLayerOf(element)!;
		expect(
			[
				layer.borderTopLeftRadius,
				layer.borderTopRightRadius,
				layer.borderBottomRightRadius,
				layer.borderBottomLeftRadius
			],
			'shape'
		).toEqual(cornersOf(element));
		expect(layer.transitionDuration, 'motion').toBe('0s');
		await releasePress();
		await expect.poll(() => stateLayerOf(element)?.opacity).toBe('0');
	}
);

Then("no button in the group shows the browser's tap highlight", (world: World) => {
	for (const each of buttons(world)) {
		expect(
			getComputedStyle(each).getPropertyValue('-webkit-tap-highlight-color'),
			each.textContent ?? ''
		).toBe('rgba(0, 0, 0, 0)');
	}
});
