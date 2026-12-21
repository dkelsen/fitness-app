import { expect } from 'vitest';
import { commands, type Locator } from 'vitest/browser';

const HOLD_MS = 600;

export function holdPress(target: Locator): Promise<void> {
	return commands.dragDown(target.selector, 0, HOLD_MS);
}

const rgbaOf = (color: string): number[] => {
	const context = document.createElement('canvas').getContext('2d')!;
	context.fillStyle = color;
	context.fillRect(0, 0, 1, 1);
	const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
	return [r, g, b, Math.round((a / 255) * 100) / 100];
};

const near = (actual: number[], expected: number[]) =>
	actual.every((value, at) => Math.abs(value - expected[at]) <= (at === 3 ? 0.01 : 4));

export async function expectStateLayer(element: Element, press: Promise<void>): Promise<void> {
	const [r, g, b] = rgbaOf(getComputedStyle(element).color);
	await expect
		.poll(() => rgbaOf(getComputedStyle(element).backgroundColor))
		.toSatisfy((layer: number[]) => near(layer, [r, g, b, 0.1]));
	await press;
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
