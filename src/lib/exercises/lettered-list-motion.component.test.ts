import { expect, it } from 'vitest';
import AllPage from '../../routes/exercises/all/+page.svelte';
import { useFullMotion } from '../testing/full-motion.js';
import {
	header,
	scroller,
	scrollToMiddleOf,
	scrollUpALittle,
	searchSlot
} from '../testing/lettered-list-screen.js';
import { openPage, type ListPageWorld } from '../testing/list-page-screen.js';
import { boxOf, nextFrame, twoFrames } from '../testing/measure.js';

const track = () => document.querySelector<HTMLElement>('.fast-scroll')!;
const onAllExercises = () => openPage({} as ListPageWorld, AllPage);

it('The first time the fast-scroll thumb shows, it fades in', async () => {
	await useFullMotion();
	await onAllExercises();
	await expect.poll(track).toBeTruthy();
	expect(getComputedStyle(track()).opacity).toBe('0');
	expect(getComputedStyle(track().querySelector('.thumb')!).pointerEvents).toBe('none');

	await scrollToMiddleOf('B');

	await nextFrame();
	expect(Number(getComputedStyle(track()).opacity)).toBeLessThan(1);
	await expect.poll(() => getComputedStyle(track()).opacity).toBe('1');
});

it('When the search bar goes away on a scroll down, the "B" header moves up with it', async () => {
	await useFullMotion();
	await onAllExercises();
	await scrollToMiddleOf('B');
	await scrollUpALittle();

	scroller().scrollTop += 40;
	await twoFrames();

	const bar = getComputedStyle(searchSlot());
	const moves = getComputedStyle(header('B'));
	expect(searchSlot().classList.contains('away')).toBe(true);
	expect(moves.transitionDuration).toBe(bar.transitionDuration.split(', ')[0]);
	expect(moves.transitionTimingFunction).toBe(
		bar.transitionTimingFunction.split(/, (?=cubic|linear|ease)/)[0]
	);
});

it('While the search bar shows over the list, the fast-scroll track starts below it', async () => {
	await onAllExercises();
	await scrollToMiddleOf('B');

	await scrollUpALittle();

	await expect.poll(() => getComputedStyle(track()).opacity).not.toBe('0');
	await expect
		.poll(() => Math.round(boxOf(track()).top - boxOf(searchSlot()).bottom))
		.toBeGreaterThanOrEqual(0);
});
