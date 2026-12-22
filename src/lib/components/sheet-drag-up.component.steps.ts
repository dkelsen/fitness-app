import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { commands, type Locator } from 'vitest/browser';
import { boxOf, heightOf, nextFrame } from '#lib/testing/measure.js';
import { handle, sheet } from '#lib/testing/sheet-locators.js';

interface World {
	fullHeight: number;
	halfHeight: number;
	held: { height: number; bottom: number };
	tops: number[];
	scrolled: number;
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

Given(
	'the Owner swiped up with a finger by {int} pixels on {string}',
	async (world: World, pixels: number, name: string) => {
		await swipeUp(muscle(name), pixels);
		let last = -1;
		await expect
			.poll(async () => {
				const before = last;
				await new Promise((resolve) => setTimeout(resolve, 100));
				last = listOf('Primary Muscle').scrollTop;
				return last > 0 && last === before;
			})
			.toBe(true);
		world.scrolled = last;
	}
);

Then('the {string} list has scrolled back up', async (world: World, name: string) => {
	await expect.poll(() => listOf(name).scrollTop).toBeLessThan(world.scrolled);
});

Then('the {string} list is still at its top', (_world: World, name: string) => {
	expect(listOf(name).scrollTop).toBe(0);
});

Then('the {string} list has scrolled down', async (_world: World, name: string) => {
	await expect.poll(() => listOf(name).scrollTop).toBeGreaterThan(0);
});

Then('the {string} sheet is still at full height', (world: World, name: string) => {
	expect(heightOf(sheet(name).element())).toBeCloseTo(world.fullHeight, 0);
});

When(
	'the Owner drags {string} up by {int} pixels, holds it, and lets go',
	async (world: World, name: string, pixels: number) => {
		const row = () => boxOf(muscle(name).element().closest('label')!).top;
		await commands.dragAndHold(muscle(name).selector, -pixels);
		await nextFrame();
		const box = boxOf(sheet('Primary Muscle').element());
		world.held = { height: box.height, bottom: box.bottom };
		world.tops = [row()];
		await commands.pressUp();
		const start = performance.now();
		const moving = () =>
			sheet('Primary Muscle').element().getAnimations({ subtree: true }).length > 0;
		while (performance.now() - start < 1500 && (world.tops.length < 6 || moving())) {
			world.tops.push(row());
			await nextFrame();
		}
	}
);

Then(
	'while held, the {string} sheet was taller than at half height, with its bottom edge at the screen bottom',
	(world: World) => {
		expect(world.held.height).toBeGreaterThan(world.halfHeight + 100);
		expect(world.held.bottom).toBeCloseTo(innerHeight, 0);
	}
);

Then('after the Owner let go, {string} never moved down', (world: World) => {
	for (let at = 1; at < world.tops.length; at++) {
		expect(world.tops[at]).toBeLessThanOrEqual(world.tops[at - 1] + 1);
	}
});

Then('the {string} sheet is at full height', (_world: World, name: string) => {
	const box = boxOf(sheet(name).element());
	expect(box.bottom).toBeCloseTo(innerHeight, 0);
	expect(box.height).toBeGreaterThan(innerHeight * 0.8);
});
