import { After, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { commands, page } from 'vitest/browser';
import { boxOf, twoFrames } from '#lib/testing/measure.js';
import { navigations } from '#lib/testing/fake-router.svelte.js';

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

const thumb = () => document.querySelector<HTMLElement>('.fast-scroll .thumb');
const shownThumb = () => {
	const element = thumb();
	return element && getComputedStyle(element.parentElement!).opacity !== '0' ? element : null;
};

Then('a fast-scroll thumb shows at the right edge, at least 48 px wide and tall', async () => {
	await expect.poll(shownThumb).not.toBeNull();
	const box = boxOf(thumb()!);
	expect(box.width).toBeGreaterThanOrEqual(48);
	expect(box.height).toBeGreaterThanOrEqual(48);
	expect(Math.round(box.right)).toBe(document.documentElement.clientWidth);
});

Then('the fast-scroll thumb hides again within 3 s', async () => {
	await expect.poll(shownThumb, { timeout: 3000 }).toBeNull();
});

interface DragWorld {
	drag: Promise<void>;
}

When(
	'the Owner drags the fast-scroll thumb to the bottom of its track',
	async (world: DragWorld) => {
		await expect.poll(shownThumb).not.toBeNull();
		world.drag = commands.dragDown(page.elementLocator(thumb()!).selector, innerHeight, 600);
	}
);

Then(
	'while the Owner drags, the thumb shows the letter of the last section',
	async (world: DragWorld) => {
		const sections = page.getByRole('main').getByRole('region').elements();
		const last = sections.at(-1)!.getAttribute('aria-label');
		await expect
			.poll(() => document.querySelector('.fast-scroll .bubble')?.textContent?.trim())
			.toBe(last);
		await world.drag;
	}
);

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
	async (world: DragWorld, part: number) => {
		await expect.poll(shownThumb).not.toBeNull();
		const track = boxOf(thumb()!.parentElement!);
		const pixels = part * track.height;
		world.drag = commands.dragDown(page.elementLocator(thumb()!).selector, pixels, 1000);
		await new Promise((resolve) => setTimeout(resolve, 500));
	}
);

Then('the thumb shows the letter of the header under the top app bar', async (world: DragWorld) => {
	const bar = boxOf(topAppBar());
	const under = document.elementFromPoint(bar.left + bar.width / 2, bar.bottom + 2);
	const stuck = under?.closest('section')?.getAttribute('aria-label');
	const bubble = document.querySelector('.fast-scroll .bubble')?.textContent?.trim();
	await world.drag;
	expect(bubble).toBe(stuck);
});

interface MotionWorld {
	motionOn?: boolean;
	pressedAt: number;
}

After(async (world: MotionWorld) => {
	if (world.motionOn) await commands.emulateMotion('reduce');
});

Given('the Device asks for {word} motion', async (world: MotionWorld, motion: string) => {
	world.motionOn = motion === 'full';
	await commands.emulateMotion(world.motionOn ? 'no-preference' : 'reduce');
});

When('the Owner presses and holds the fast-scroll thumb', async (world: MotionWorld) => {
	await expect.poll(shownThumb).not.toBeNull();
	await commands.pressDown(page.elementLocator(thumb()!).selector);
	world.pressedAt = performance.now();
});

When('the Owner lifts the finger from the fast-scroll thumb', async (world: MotionWorld) => {
	const held = performance.now() - world.pressedAt;
	await new Promise((resolve) => setTimeout(resolve, Math.max(0, 600 - held)));
	await commands.pressUp();
});

const letterFade = () => {
	const bubble = document.querySelector('.fast-scroll .bubble');
	if (!bubble) return null;
	const style = getComputedStyle(bubble);
	return {
		property: style.transitionProperty,
		duration: style.transitionDuration,
		curve: style.transitionTimingFunction,
		opacity: Math.round(Number(style.opacity))
	};
};

Then(
	'the letter fades {word} with the {string} curve',
	async (world: MotionWorld, way: string, curve: string) => {
		const opacity = way === 'in' ? 1 : 0;
		const fullMotionTime = world.motionOn ? { duration: '0.15s' } : {};
		await expect
			.poll(letterFade)
			.toMatchObject({ property: 'opacity', curve, opacity, ...fullMotionTime });
	}
);

const shownBubble = () => {
	const bubble = document.querySelector<HTMLElement>('.fast-scroll .bubble');
	return bubble?.textContent?.trim() && getComputedStyle(bubble).opacity !== '0' ? bubble : null;
};

Then(
	'while the Owner drags, the bubble is 56 px tall and its text fits inside it',
	async (world: DragWorld) => {
		await expect.poll(shownBubble).not.toBeNull();
		const bubble = shownBubble()!;
		expect(bubble.textContent!.trim().length).toBeGreaterThan(1);
		expect(Math.round(boxOf(bubble).height)).toBe(56);
		expect(bubble.scrollWidth).toBeLessThanOrEqual(bubble.clientWidth);
		expect(boxOf(bubble).left).toBeGreaterThanOrEqual(0);
		await world.drag;
	}
);

Then('while the Owner drags, the bubble is a 56 px square', async (world: DragWorld) => {
	await expect.poll(shownBubble).not.toBeNull();
	const box = boxOf(shownBubble()!);
	expect([Math.round(box.width), Math.round(box.height)]).toEqual([56, 56]);
	await world.drag;
});
