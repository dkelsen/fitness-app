import { Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import { nextFrame } from '#lib/testing/measure.js';

const track = () => document.querySelector<HTMLElement>('.fast-scroll')!;

Given('the fast-scroll thumb is in the page but hidden', async () => {
	await expect.poll(track).toBeTruthy();
	expect(getComputedStyle(track()).opacity).toBe('0');
	expect(getComputedStyle(track().querySelector('.thumb')!).pointerEvents).toBe('none');
});

Then('the fast-scroll thumb fades in, not shows at once', async () => {
	await nextFrame();
	const opacity = Number(getComputedStyle(track()).opacity);
	expect(opacity).toBeLessThan(1);
	await expect.poll(() => getComputedStyle(track()).opacity).toBe('1');
});
