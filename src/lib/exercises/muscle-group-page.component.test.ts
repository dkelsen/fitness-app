import { it } from 'vitest';
import {
	dragThumbToBottom,
	expectHeaderOnTop,
	expectHeaderUnderSearchBar,
	expectHeaderUnderTopBar,
	expectLongNameFitsBubble,
	openGroupPage,
	scrollToMiddleOf,
	scrollUpALittle
} from '../testing/lettered-list-screen.js';
import type { ListPageWorld } from '../testing/list-page-screen.js';

async function inTheHamstrings() {
	await openGroupPage({} as ListPageWorld, 'legs');
	await scrollToMiddleOf('Hamstrings');
}

it('Scrolled into the "Hamstrings" Exercises, the "Hamstrings" header stays at the top, under the top app bar', async () => {
	await inTheHamstrings();

	await expectHeaderUnderTopBar('Hamstrings');
	expectHeaderOnTop('Hamstrings');
});

it('When the search bar comes back on a scroll up, the "Hamstrings" header moves down to sit under it', async () => {
	await inTheHamstrings();

	await scrollUpALittle();

	await expectHeaderUnderSearchBar('Hamstrings');
});

it('While the Owner drags the fast-scroll thumb, a long Muscle name fits inside the bubble', async () => {
	await inTheHamstrings();

	await dragThumbToBottom();

	await expectLongNameFitsBubble();
});
