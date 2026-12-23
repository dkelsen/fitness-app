import { expect, it } from 'vitest';
import { swallowClickOfPress } from './outside-press.js';

const click = (target: EventTarget, detail: number) => {
	const event = new CustomEvent('click', { detail, cancelable: true });
	target.dispatchEvent(event);
	return event.defaultPrevented;
};

const pointer = (target: EventTarget, type: string) => target.dispatchEvent(new Event(type));

it('swallows the click that ends the press', () => {
	const target = new EventTarget();
	swallowClickOfPress(target);

	expect(click(target, 1)).toBe(true);
	expect(click(target, 1)).toBe(false);
});

it('lets a click from the keyboard, a script or a screen reader through, after a press that gave no click', () => {
	const target = new EventTarget();
	swallowClickOfPress(target);

	expect(click(target, 0)).toBe(false);
});

it('lets the next click through after the press is cancelled', () => {
	const target = new EventTarget();
	swallowClickOfPress(target);

	pointer(target, 'pointercancel');

	expect(click(target, 1)).toBe(false);
});

it('stops at the next press', () => {
	const target = new EventTarget();
	swallowClickOfPress(target);

	pointer(target, 'pointerdown');

	expect(click(target, 1)).toBe(false);
});
