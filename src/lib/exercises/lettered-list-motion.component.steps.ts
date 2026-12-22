import { Given, Then, When } from 'quickpickle';
import { page } from 'vitest/browser';
import { expect } from 'vitest';
import { boxOf, nextFrame, twoFrames } from '#lib/testing/measure.js';

const scroller = () => document.getElementById('page-scroll')!;
const searchSlot = () =>
	page.getByRole('button', { name: 'Search Exercises', exact: true }).element().parentElement!;
const header = (letter: string) =>
	page.getByRole('region', { name: letter, exact: true }).element().firstElementChild!;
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

When('the Owner scrolls down a little', async () => {
	scroller().scrollTop += 40;
	await twoFrames();
});

Then(
	'the {string} header moves with the same duration and curve as the search bar',
	(_world: unknown, letter: string) => {
		const bar = getComputedStyle(searchSlot());
		const moves = getComputedStyle(header(letter));
		expect(searchSlot().classList.contains('away')).toBe(true);
		expect(moves.transitionDuration).toBe(bar.transitionDuration.split(', ')[0]);
		expect(moves.transitionTimingFunction).toBe(
			bar.transitionTimingFunction.split(/, (?=cubic|linear|ease)/)[0]
		);
	}
);

Then('the fast-scroll track starts below the search bar', async () => {
	await expect.poll(() => getComputedStyle(track()).opacity).not.toBe('0');
	await expect
		.poll(() => Math.round(boxOf(track()).top - boxOf(searchSlot()).bottom))
		.toBeGreaterThanOrEqual(0);
});
