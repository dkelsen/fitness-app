import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import {
	expectBackOnScreen,
	expectShownInFull,
	opacityOf,
	openSubPage,
	scrollDown,
	smallTitle,
	type TopAppBarWorld
} from '#lib/testing/top-app-bar-screen.js';

Given('a long sub-page titled {string}', (world: TopAppBarWorld, title: string) =>
	openSubPage(world, title)
);

When('the Owner scrolls the page down by {int} pixels', (_world: TopAppBarWorld, pixels: number) =>
	scrollDown(pixels)
);

Then('the Owner still sees the title {string}', async (world: TopAppBarWorld, title: string) => {
	await expect.poll(() => opacityOf(smallTitle(world, title))).toBe('1');
	const box = smallTitle(world, title).getBoundingClientRect();
	expect(box.top).toBeGreaterThanOrEqual(0);
	expect(box.bottom).toBeLessThanOrEqual(innerHeight);
});

Then('Back is on the screen', (world: TopAppBarWorld) => expectBackOnScreen(world));

Then(
	'the Owner can read all of the title {string}',
	async (world: TopAppBarWorld, title: string) => {
		await expectShownInFull(world, title);
	}
);
