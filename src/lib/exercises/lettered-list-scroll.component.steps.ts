import { After, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { commands, page } from 'vitest/browser';
import {
	dragThumbToBottom,
	expectThumbGone,
	header,
	shownThumb,
	pressAndHoldThumb,
	scroller,
	scrollToMiddleOf,
	scrollUpALittle,
	searchSlot,
	section,
	thumb,
	topAppBar
} from '#lib/testing/lettered-list-screen.js';
import { boxOf, isOnTop, twoFrames } from '#lib/testing/measure.js';
import { navigations } from '#lib/testing/fake-router.svelte.js';

When(
	'the Owner scrolls down to the middle of the {string} Exercises',
	async (_world: unknown, letter: string) => {
		await scrollToMiddleOf(letter);
	}
);

Then(
	'the Owner still sees that these are the {string} Exercises',
	async (_world: unknown, letter: string) => {
		await expect.element(page.elementLocator(header(letter))).toBeVisible();
		await expect.poll(() => isOnTop(header(letter))).toBe(true);
	}
);

When('the Owner scrolls up a little', async () => {
	await scrollUpALittle();
});

Then('the Owner is offered fast scrolling', async () => {
	await expect.poll(shownThumb).not.toBeNull();
});

Then('the offer of fast scrolling goes out of the way within 3 s', async () => {
	await expectThumbGone();
});

When('the Owner drags the fast-scroll thumb to the bottom of its track', async () => {
	await dragThumbToBottom();
});

Then('the list has scrolled to its end', async () => {
	const root = scroller();
	await expect
		.poll(() => Math.ceil(root.scrollTop + root.clientHeight))
		.toBeGreaterThanOrEqual(root.scrollHeight - 1);
});

When('the Owner scrolls the page', async () => {
	scroller().scrollTop += 100;
	await twoFrames();
});

Then('no fast-scroll thumb shows', async () => {
	await new Promise((resolve) => setTimeout(resolve, 200));
	expect(shownThumb()).toBeNull();
});

Then('the page has the browser scrollbar', () => {
	expect(getComputedStyle(scroller()).scrollbarWidth).toBe('auto');
});

interface TapWorld {
	menuButton: Element;
}

When(
	'the Owner taps the ⋮ button that sits under the fast-scroll thumb',
	async (world: TapWorld) => {
		await expect.poll(shownThumb).not.toBeNull();
		const box = boxOf(thumb()!);
		const y = box.top + box.height / 2;
		const buttons = page.getByRole('button', { name: /^More actions for / }).elements();
		const under = buttons.find((button) => {
			const it = boxOf(button);
			return it.top <= y && it.bottom >= y && it.right > box.left;
		});
		expect(under, 'a ⋮ button sits under the thumb').toBeDefined();
		world.menuButton = under!;
		await commands.pressDown(page.elementLocator(thumb()!).selector);
		await commands.pressUp();
	}
);

Then('the menu of that row opens', async (world: TapWorld) => {
	await expect
		.element(page.elementLocator(world.menuButton))
		.toHaveAttribute('aria-expanded', 'true');
});

interface SwipeWorld {
	navigationsBefore: number;
}

When(
	'the Owner swipes sideways from the fast-scroll thumb onto the row under it',
	async (world: SwipeWorld) => {
		await expect.poll(shownThumb).not.toBeNull();
		world.navigationsBefore = navigations.length;
		await commands.dragBy(page.elementLocator(thumb()!).selector, -160, 0);
	}
);

Then('no Exercise opens and no row menu opens', async (world: SwipeWorld) => {
	await new Promise((resolve) => setTimeout(resolve, 200));
	expect(navigations.length).toBe(world.navigationsBefore);
	expect(document.querySelector('[aria-expanded="true"]')).toBeNull();
});

When(
	"the Owner long-presses the fast-scroll thumb over a row's ⋮ button",
	async (world: SwipeWorld) => {
		await expect.poll(shownThumb).not.toBeNull();
		world.navigationsBefore = navigations.length;
		await commands.pressDown(page.elementLocator(thumb()!).selector);
		await new Promise((resolve) => setTimeout(resolve, 800));
		await commands.pressUp();
	}
);

When(
	'the Owner drags the fast-scroll thumb {float} of the way down and holds it',
	async (_world: unknown, part: number) => {
		await expect.poll(shownThumb).not.toBeNull();
		const track = boxOf(thumb()!.parentElement!);
		const pixels = part * track.height;
		await commands.dragAndHold(page.elementLocator(thumb()!).selector, pixels);
	}
);

Then('the thumb shows the letter of the header under the top app bar', async () => {
	const bar = boxOf(topAppBar());
	const under = document.elementFromPoint(bar.left + bar.width / 2, bar.bottom + 2);
	const stuck = under?.closest('section')?.getAttribute('aria-label');
	const bubble = document.querySelector('.fast-scroll .bubble')?.textContent?.trim();
	await commands.pressUp();
	expect(bubble).toBe(stuck);
});

interface MotionWorld {
	motionOn?: boolean;
}

After(async (world: MotionWorld) => {
	if (world.motionOn) await commands.emulateMotion('reduce');
});

Given('the Device asks for {word} motion', async (world: MotionWorld, motion: string) => {
	world.motionOn = motion === 'full';
	await commands.emulateMotion(world.motionOn ? 'no-preference' : 'reduce');
});

When('the Owner presses and holds the fast-scroll thumb', async () => {
	await pressAndHoldThumb();
});

When(
	'the page scrolls up until the top of the {string} Exercises is {int} px under the top app bar',
	async (_world: unknown, letter: string, gap: number) => {
		const box = boxOf(section(letter).element());
		scroller().scrollTop -= boxOf(topAppBar()).bottom + gap - box.top;
		await twoFrames();
	}
);

Then(
	'once the header stops sliding, the thumb shows the letter of the header under the search bar',
	async () => {
		const stuck = () => {
			const bar = boxOf(searchSlot());
			const under = document.elementFromPoint(bar.left + bar.width / 2, bar.bottom + 2);
			const part = under?.closest('section');
			const header = part?.firstElementChild;
			if (!header || Math.round(boxOf(header).top - bar.bottom) !== 0) return null;
			return part.getAttribute('aria-label');
		};
		await expect.poll(stuck).not.toBeNull();
		const bubble = () => document.querySelector('.fast-scroll .bubble')?.textContent?.trim();
		await expect.poll(bubble).toBe(stuck());
		await commands.pressUp();
	}
);

Then('the menu of that row opens with no focus ring on its first item', async () => {
	const first = page.getByRole('menuitem').first();
	await expect.element(first).toHaveFocus();
	expect(first.element().matches(':focus-visible')).toBe(false);
});

interface StepDragWorld {
	steps: { thumbGap: number; scrollGap: number }[];
	barRoom: { before: string; after: string };
	scrollPerPixel: number;
}

const barRoom = () => scroller().style.getPropertyValue('--bar-room');

When(
	'the Owner drags the fast-scroll thumb down 4 px at a time, while the search bar hides',
	async (world: StepDragWorld) => {
		await expect.poll(shownThumb).not.toBeNull();
		const root = scroller();
		const thumbTop = boxOf(thumb()!).top;
		const scrollTop = root.scrollTop;
		const room = boxOf(thumb()!.parentElement!).height - 48;
		world.scrollPerPixel = (root.scrollHeight - root.clientHeight) / room;
		world.barRoom = { before: barRoom(), after: '' };
		world.steps = [];
		await commands.pressDown(page.elementLocator(thumb()!).selector);
		for (let travel = 4; travel <= 40; travel += 4) {
			await commands.moveHeldBy(4);
			await twoFrames();
			if (travel <= 8) continue;
			world.steps.push({
				thumbGap: Math.round(boxOf(thumb()!).top - thumbTop - travel),
				scrollGap: Math.round(root.scrollTop - scrollTop - travel * world.scrollPerPixel)
			});
		}
		world.barRoom.after = barRoom();
		await commands.pressUp();
	}
);

Then('at each step the thumb stayed under the finger', (world: StepDragWorld) => {
	expect(world.barRoom.before).not.toBe('0px');
	expect(world.barRoom.after).toBe('0px');
	for (const step of world.steps) expect(Math.abs(step.thumbGap)).toBeLessThanOrEqual(1);
});

Then('at each step the list scrolled in step with the finger', (world: StepDragWorld) => {
	const slack = Math.ceil(world.scrollPerPixel);
	for (const step of world.steps) expect(Math.abs(step.scrollGap)).toBeLessThanOrEqual(slack);
});
