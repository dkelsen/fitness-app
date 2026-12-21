import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { commands, page, type Locator } from 'vitest/browser';
import { heightOf } from '#lib/testing/measure.js';

interface World {
	fullHeight: number;
}

const sheet = (name: string) => page.getByRole('dialog', { name, exact: true });
const muscle = (name: string) => sheet('Primary muscle').getByRole('radio', { name, exact: true });
const PARTS: Record<string, () => Locator> = {
	'Muscle list': () => muscle('Lats'),
	'drag handle': () => sheet('Primary muscle').getByRole('button', { name: /sheet$/ })
};

function listOf(name: string): Element {
	let element: Element | null = sheet(name).getByRole('radiogroup').element();
	while (element && element.scrollHeight <= element.clientHeight) element = element.parentElement;
	if (!element) throw new Error(`The ${name} sheet has no list that scrolls`);
	return element;
}

const swipeUp = (target: Locator, pixels: number) => commands.swipe(target.selector, -pixels);

Given(
	'the Owner expanded the {string} sheet to full height',
	async (world: World, name: string) => {
		const halfHeight = heightOf(sheet(name).element());
		await sheet(name).getByRole('button', { name: 'Expand sheet', exact: true }).click();
		await expect.poll(() => heightOf(sheet(name).element())).toBeGreaterThan(halfHeight);
		world.fullHeight = heightOf(sheet(name).element());
	}
);

When(
	'the Owner swipes up with a finger by {int} pixels on the Muscle list',
	(_world: World, pixels: number) => swipeUp(PARTS['Muscle list'](), pixels)
);

When(
	'the Owner swipes up with a finger by {int} pixels on the drag handle',
	(_world: World, pixels: number) => swipeUp(PARTS['drag handle'](), pixels)
);

When(
	'the Owner swipes up with a finger by {int} pixels on {string}',
	(_world: World, pixels: number, name: string) => swipeUp(muscle(name), pixels)
);

Then('the {string} list is still at its top', (_world: World, name: string) => {
	expect(listOf(name).scrollTop).toBe(0);
});

Then('the {string} list has scrolled down', async (_world: World, name: string) => {
	await expect.poll(() => listOf(name).scrollTop).toBeGreaterThan(0);
});

Then('the {string} sheet is still at full height', (world: World, name: string) => {
	expect(heightOf(sheet(name).element())).toBeCloseTo(world.fullHeight, 0);
});
