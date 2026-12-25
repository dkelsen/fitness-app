import { expect } from 'vitest';
import { commands, type Locator } from 'vitest/browser';

let held = false;

export async function holdPress(target: Locator): Promise<void> {
	held = true;
	await commands.pressDown(target.selector);
}

export async function releasePress(): Promise<void> {
	if (!held) return;
	held = false;
	await commands.pressUp();
}

export async function swipeFullyLeft(target: Locator): Promise<void> {
	await commands.dragBy(target.selector, -Math.ceil(innerWidth * 0.75), 0);
}

const number = String.raw`(-?[\d.]+(?:e-?\d+)?)`;
const srgb = new RegExp(String.raw`^color\(srgb ${number} ${number} ${number}(?: / ${number})?\)$`);
const rgb = new RegExp(String.raw`^rgba?\(${number}, ${number}, ${number}(?:, ${number})?\)$`);

const rgbaOf = (color: string): number[] => {
	const exact = srgb.exec(color);
	if (exact) {
		const [, r, g, b, a = '1'] = exact;
		return [...[r, g, b].map((part) => Number(part) * 255), Number(a)];
	}
	const bytes = rgb.exec(color);
	if (!bytes) throw new Error(`Can't read the colour "${color}"`);
	const [, r, g, b, a = '1'] = bytes;
	return [Number(r), Number(g), Number(b), Number(a)];
};

const near = (actual: number[], expected: number[]) =>
	actual.every((value, at) => Math.abs(value - expected[at]) <= (at === 3 ? 0.01 : 4));

export async function expectStateLayer(element: Element, press: Promise<void>): Promise<void> {
	await press;
	const [r, g, b] = rgbaOf(getComputedStyle(element).color);
	await expect
		.poll(() => rgbaOf(getComputedStyle(element).backgroundColor))
		.toSatisfy((layer: number[]) => near(layer, [r, g, b, 0.1]));
	await releasePress();
}

export async function expectStateLayerOverFill(element: Element): Promise<void> {
	const [r, g, b] = rgbaOf(getComputedStyle(element).color);
	await expect.poll(() => getComputedStyle(element).backgroundImage).toMatch(/^linear-gradient\(/);
	const layers = getComputedStyle(element).backgroundImage.match(/(?:color|rgba?)\([^)]*\)/g) ?? [];
	expect(layers).toHaveLength(2);
	for (const layer of layers) {
		expect(rgbaOf(layer)).toSatisfy((actual: number[]) => near(actual, [r, g, b, 0.1]));
	}
}

export function expectNoBrowserPressLook(element: Element): void {
	const style = getComputedStyle(element);
	expect(style.getPropertyValue('-webkit-tap-highlight-color'), 'tap highlight').toBe(
		'rgba(0, 0, 0, 0)'
	);
	expect(style.userSelect, 'text selection').toBe('none');
}

const LONG_PRESS_HOLD_MS = 500;

function touch(element: Element, type: string) {
	const box = element.getBoundingClientRect();
	element.dispatchEvent(
		new PointerEvent(type, {
			bubbles: true,
			pointerId: 7,
			pointerType: 'touch',
			isPrimary: true,
			button: 0,
			buttons: type === 'pointerup' ? 0 : 1,
			clientX: box.left + box.width / 2,
			clientY: box.top + box.height / 2
		})
	);
}

export async function longPressByTouch(element: HTMLElement): Promise<void> {
	touch(element, 'pointerdown');
	await new Promise((resolve) => setTimeout(resolve, LONG_PRESS_HOLD_MS));
	touch(element, 'pointerup');
	element.click();
	await new Promise(requestAnimationFrame);
}
