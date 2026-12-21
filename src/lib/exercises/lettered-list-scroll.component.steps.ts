import { Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { page } from 'vitest/browser';
import { boxOf, twoFrames } from '#lib/testing/measure.js';

const scroller = () => document.getElementById('page-scroll')!;
const section = (letter: string) => page.getByRole('region', { name: letter, exact: true });
const header = (letter: string) => section(letter).element().firstElementChild!;
const topAppBar = () => page.getByRole('main').element().querySelector('header')!;

When(
	'the Owner scrolls down to the middle of the {string} Exercises',
	async (_world: unknown, letter: string) => {
		await expect.element(section(letter)).toBeVisible();
		const box = boxOf(section(letter).element());
		scroller().scrollTop += box.top + box.height / 2 - boxOf(topAppBar()).bottom;
		await twoFrames();
	}
);

Then(
	'the {string} header sits right under the top app bar',
	async (_world: unknown, letter: string) => {
		await expect
			.poll(() => Math.round(boxOf(header(letter)).top - boxOf(topAppBar()).bottom))
			.toBe(0);
	}
);

Then(
	'the {string} header covers the rows that scroll under it',
	(_world: unknown, letter: string) => {
		const box = boxOf(header(letter));
		const onTop = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
		expect(header(letter).contains(onTop)).toBe(true);
	}
);

const searchBar = () =>
	page.getByRole('button', { name: 'Search Exercises', exact: true }).element();
const searchSlot = () => searchBar().parentElement!;

When('the Owner scrolls up a little', async () => {
	scroller().scrollTop -= 40;
	await twoFrames();
});

Then(
	'the {string} header sits right under the search bar',
	async (_world: unknown, letter: string) => {
		await expect
			.poll(() => Math.round(boxOf(header(letter)).top - boxOf(searchSlot()).bottom))
			.toBe(0);
	}
);

Then('the search bar is drawn over the rows and the header, not under them', () => {
	const box = boxOf(searchBar());
	const onTop = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
	expect(searchBar().contains(onTop)).toBe(true);
});
