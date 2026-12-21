import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { commands, type Locator } from 'vitest/browser';
import { heightOf } from '#lib/testing/measure.js';
import { handle, sheet } from '#lib/testing/sheet-locators.js';

interface World {
	fullHeight: number;
}

const muscle = (name: string) => sheet('Primary Muscle').getByRole('radio', { name, exact: true });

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
	(_world: World, pixels: number) => swipeUp(muscle('Lats'), pixels)
);

When(
	'the Owner swipes up with a finger by {int} pixels on the drag handle',
	(_world: World, pixels: number) => swipeUp(handle('Primary Muscle'), pixels)
);

When(
	'the Owner swipes up with a finger by {int} pixels on {string}',
	(_world: World, pixels: number, name: string) => swipeUp(muscle(name), pixels)
);

When(
	'the Owner swipes down with a finger by {int} pixels on {string}',
	(_world: World, pixels: number, name: string) => commands.swipe(muscle(name).selector, pixels)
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
