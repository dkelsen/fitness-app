import { expect, it } from 'vitest';
import { commands } from 'vitest/browser';
import AllPage from '../../routes/exercises/all/+page.svelte';
import {
	dragThumbToBottom,
	expectHeaderOnTop,
	expectHeaderUnderSearchBar,
	expectHeaderUnderTopBar,
	expectLetterFade,
	expectSearchBarOnTop,
	expectSquareBubble,
	expectThumbGone,
	expectWideThumbAtEdge,
	expectThumbLetter,
	liftFromThumb,
	pressAndHoldThumb,
	scroller,
	scrollToMiddleOf,
	scrollUpALittle
} from '../testing/lettered-list-screen.js';
import { addToDevice } from '../testing/exercise-screens.js';
import { openPage, type ListPageWorld } from '../testing/list-page-screen.js';

async function inTheBs() {
	await openPage({} as ListPageWorld, AllPage);
	await scrollToMiddleOf('B');
}

async function fadesWith(motion: 'full' | 'reduced', curve: string) {
	const full = motion === 'full';
	await commands.emulateMotion(full ? 'no-preference' : 'reduce');
	await inTheBs();

	const pressedAt = await pressAndHoldThumb();
	await expectLetterFade('in', curve, full);
	await liftFromThumb(pressedAt);
	await expectLetterFade('out', curve, full);
}

it('Scrolled into the "B" Exercises, the "B" header stays at the top, under the top app bar', async () => {
	await inTheBs();

	await expectHeaderUnderTopBar('B');
	expectHeaderOnTop('B');
});

it('When the search bar comes back on a scroll up, the "B" header moves down to sit under it', async () => {
	await inTheBs();

	await scrollUpALittle();

	await expectHeaderUnderSearchBar('B');
	expectSearchBarOnTop();
});

it('A scroll shows a 48 px fast-scroll thumb at the right edge, which hides again', async () => {
	await inTheBs();

	await expectWideThumbAtEdge();
	await expectThumbGone();
});

it('A long list with a fast-scroll thumb hides the browser scrollbar', async () => {
	await inTheBs();

	expect(getComputedStyle(scroller()).scrollbarWidth).toBe('none');
});

it('The fast-scroll letter fades in and out, with <motion> motion | full | cubic-bezier(0.31, 0.94, 0.34, 1) |', async () => {
	await fadesWith('full', 'cubic-bezier(0.31, 0.94, 0.34, 1)');
});

it('The fast-scroll letter fades in and out, with <motion> motion | reduced | linear |', async () => {
	await fadesWith('reduced', 'linear');
});

it('While the Owner drags the fast-scroll thumb, the letter bubble is a 56 px square', async () => {
	await inTheBs();

	await dragThumbToBottom();

	await expectSquareBubble();
});

it('At the end of a list with names that start with a number, the fast-scroll thumb shows "#"', async () => {
	for (let angle = 10; angle < 25; angle++) await addToDevice(`${angle}° Calf Raise`, 'calves');
	await inTheBs();

	await dragThumbToBottom();

	await expectThumbLetter('#');
});

it('At the end of a list with only 2 names that start with a number, the fast-scroll thumb shows "#"', async () => {
	for (const angle of [10, 11]) await addToDevice(`${angle}° Calf Raise`, 'calves');
	await inTheBs();

	await dragThumbToBottom();

	await expectThumbLetter('#');
});
