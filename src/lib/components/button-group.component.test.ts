import { expect, it } from 'vitest';
import {
	button,
	buttons,
	expectOnlyPressed,
	group,
	showButtonGroup,
	type ButtonGroupWorld
} from '../testing/button-group-screen.js';
import {
	WCAG_MIN_BOUNDARY_CONTRAST,
	wcagBoundaryContrastOnBackground
} from '../testing/contrast.js';
import { boxOf, colorOfToken } from '../testing/measure.js';
import { holdPress, releasePress } from '../testing/press.js';

const MIN_TARGET_PX = 48;

async function loggedAs() {
	const world = {} as ButtonGroupWorld;
	await showButtonGroup(world, 'Logged as', ['Weight × reps', 'Seconds held'], 'Weight × reps');
	return world;
}

const token = (name: string) =>
	getComputedStyle(document.documentElement).getPropertyValue(name).trim();

const cornersOf = (element: Element) => {
	const style = getComputedStyle(element);
	return [
		style.borderTopLeftRadius,
		style.borderTopRightRadius,
		style.borderBottomRightRadius,
		style.borderBottomLeftRadius
	];
};

const labelBox = (element: Element) => {
	const text = [...element.childNodes].find(
		(node) => node.textContent?.trim() && !(node instanceof SVGElement)
	)!;
	const range = document.createRange();
	range.selectNodeContents(text);
	return range.getBoundingClientRect();
};

const stateLayerOf = (element: Element) =>
	(['::before', '::after'] as const)
		.map((pseudo) => getComputedStyle(element, pseudo))
		.find((style) => style.content !== 'none' && style.content !== 'normal');

function expectSharedRadiusOutside(world: ButtonGroupWorld, name: string) {
	const element = button(world, name).element();
	const first = element === buttons(world)[0];
	const radius = token('--radius');
	const outer = first ? [radius, '0px', '0px', radius] : ['0px', radius, radius, '0px'];
	expect(cornersOf(element)).toEqual(outer);
}

it('A tap presses a button, which shows a check mark and keeps its shape', async () => {
	const world = await loggedAs();

	await button(world, 'Seconds held').click();

	await expectOnlyPressed(world, 'Seconds held');
	const element = button(world, 'Seconds held').element();
	await expect.poll(() => element.querySelector('svg')).not.toBeNull();
	const check = boxOf(element.querySelector('svg')!);
	expect(check.width, 'check mark width').toBeGreaterThan(0);
	expect(check.right, 'check mark before the label').toBeLessThanOrEqual(labelBox(element).left);
	expect(button(world, 'Weight × reps').element().querySelector('svg')).toBeNull();
	expectSharedRadiusOutside(world, 'Weight × reps');
	expectSharedRadiusOutside(world, 'Seconds held');
});

it('The pressed button fills in accent with accent-ink text', async () => {
	const world = await loggedAs();

	const style = getComputedStyle(button(world, 'Weight × reps').element());
	expect(style.backgroundColor).toBe(colorOfToken('--accent'));
	expect(style.color).toBe(colorOfToken('--accent-ink'));
});

it('Each button has a boundary that can be seen', async () => {
	const world = await loggedAs();

	for (const each of buttons(world)) {
		expect(wcagBoundaryContrastOnBackground(each), each.textContent ?? '').toBeGreaterThanOrEqual(
			WCAG_MIN_BOUNDARY_CONTRAST
		);
	}
});

it('The group fills its width, and each button is a full touch target', async () => {
	const world = await loggedAs();

	const element = group(world).element();
	expect(boxOf(element).width).toBe(boxOf(element.parentElement!).width);
	for (const each of buttons(world)) {
		expect(boxOf(each).height).toBeGreaterThanOrEqual(MIN_TARGET_PX);
	}
});

it('Each button label is in the button type, 16 px at weight 500', async () => {
	const world = await loggedAs();

	for (const each of buttons(world)) {
		const style = getComputedStyle(each);
		expect([style.fontSize, style.fontWeight], each.textContent ?? '').toEqual(['16px', '500']);
	}
});

it("A press shows a state layer in the button's own shape, and no browser tap highlight", async () => {
	const world = await loggedAs();
	const press = holdPress(button(world, 'Seconds held'));

	const element = button(world, 'Seconds held').element();
	await press;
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
	for (const each of buttons(world)) {
		expect(
			getComputedStyle(each).getPropertyValue('-webkit-tap-highlight-color'),
			each.textContent ?? ''
		).toBe('rgba(0, 0, 0, 0)');
	}
});
