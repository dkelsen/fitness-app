import { After, Given, Then, When } from 'quickpickle';
import { expect, vi } from 'vitest';
import { commands, userEvent } from 'vitest/browser';
import { back, openEntry, replaceEntry } from '#lib/testing/fake-router.svelte.js';
import { boxOf, middleOf, nextFrame, twoFrames } from '#lib/testing/measure.js';
import { releasePress } from '../testing/press.js';
import {
	givenDayHolding,
	main,
	openProgramPage,
	rowOf,
	rowTexts
} from '../testing/program-screen.js';
import {
	dragOnto,
	handleOf,
	hold,
	indexOf,
	letGo,
	listOf,
	moveFingerTo,
	savedNames,
	type HeldRowWorld
} from '../testing/held-row-screen.js';

type World = HeldRowWorld & {
	scrolled: number;
	touching?: boolean;
};

const tabsOf = (world: World) =>
	main(world).getByRole('tablist', { name: 'Workout Days' }).element();

const pageScroll = (): HTMLElement => {
	const scroller = document.getElementById('page-scroll');
	if (!scroller) throw new Error('no page scroller');
	return scroller;
};

const exerciseNames = (count: number) =>
	Array.from({ length: count }, (_, at) => `Drag Exercise ${String(at + 1).padStart(2, '0')}`);

const slowRowMoves = () =>
	document.documentElement.style.setProperty('--motion-spatial-default', '1500ms');

After(async (world: World) => {
	document.documentElement.style.removeProperty('--motion-spatial-default');
	if (world.touching) {
		world.touching = false;
		await commands.touchCancel();
	}
	await letGo(world);
});

async function scrollEnds(): Promise<void> {
	let last = -1;
	await vi.waitFor(
		async () => {
			const before = last;
			await new Promise((resolve) => setTimeout(resolve, 150));
			last = pageScroll().scrollTop;
			if (last !== before) throw new Error('the page still scrolls');
		},
		{ timeout: 10000, interval: 0 }
	);
}

Given(
	'the Workout Day {string} holds {int} Exercises',
	async (world: World, day: string, count: number) => {
		await givenDayHolding(world, day, exerciseNames(count));
		await openProgramPage(world);
	}
);

Given(
	'the Workout Day {string} holds {int} Exercises, scrolled to the end',
	async (world: World, day: string, count: number) => {
		const names = exerciseNames(count);
		await givenDayHolding(world, day, names);
		await openProgramPage(world);
		await expect.element(handleOf(world, names[count - 1])).toBeInTheDocument();
		pageScroll().scrollTop = pageScroll().scrollHeight;
		await twoFrames();
	}
);

Given(
	'the Owner has dragged {string} above {string}',
	(world: World, name: string, other: string) => dragOnto(world, name, other, 'top')
);

Given('the Owner came to {string} from the Programs page', async (world: World, day: string) => {
	expect(day).toBe(world.day);
	const path = `/programs/${world.programId}`;
	replaceEntry('/programs');
	openEntry(path);
	await expect.element(listOf(world)).toBeVisible();
});

Given(
	'the Owner holds {string} by its handle above {string}',
	async (world: World, name: string, above: string) => {
		await hold(world, name);
		await moveFingerTo(world, boxOf(rowOf(world, above).element()).top + 8);
		await vi.waitFor(() => {
			if (indexOf(world, name) !== 0) throw new Error('not moved yet');
		});
	}
);

Given(
	'the Owner holds {string} by touch above {string}',
	async (world: World, name: string, above: string) => {
		const handle = handleOf(world, name);
		await expect.element(handle).toBeVisible();
		const from = middleOf(boxOf(handle.element()));
		world.touching = true;
		await commands.touchDown(handle.selector);
		await commands.touchMoveBy(0, boxOf(rowOf(world, above).element()).top + 8 - from);
		await vi.waitFor(() => {
			if (indexOf(world, name) !== 0) throw new Error('not moved yet');
		});
	}
);

Given(
	'the Owner holds {string} by its handle just above the middle of {string}',
	async (world: World, name: string, other: string) => {
		slowRowMoves();
		await hold(world, name);
		await moveFingerTo(world, middleOf(boxOf(rowOf(world, other).element())) - 8);
		await vi.waitFor(() => {
			if (indexOf(world, other) !== 2) throw new Error('not moved yet');
		});
	}
);

When(
	'the Owner holds {string} by its handle far below the list',
	async (world: World, name: string) => {
		await hold(world, name);
		await moveFingerTo(world, boxOf(listOf(world).element()).bottom + 200);
	}
);

When(
	'the Owner holds {string} by its handle far above the list',
	async (world: World, name: string) => {
		await hold(world, name);
		await moveFingerTo(world, Math.max(boxOf(listOf(world).element()).top - 200, 1));
	}
);

When(
	'the Owner holds {string} by its handle at the bottom edge of the page',
	async (world: World, name: string) => {
		await hold(world, name);
		world.scrolled = pageScroll().scrollTop;
		await moveFingerTo(world, boxOf(pageScroll()).bottom - 8);
	}
);

When(
	'the Owner holds {string} by its handle just under the tabs',
	async (world: World, name: string) => {
		await hold(world, name);
		world.scrolled = pageScroll().scrollTop;
		await moveFingerTo(world, boxOf(tabsOf(world)).bottom + 8);
	}
);

When(
	'the Owner moves the finger down {int} pixels while {string} slides',
	async (world: World, pixels: number, name: string) => {
		const row = rowOf(world, name).element();
		await vi.waitFor(() => {
			if (!row.getAnimations().length) throw new Error(`${name} does not slide yet`);
		});
		await moveFingerTo(world, world.pointerY + pixels);
		await twoFrames();
	}
);

When(
	'the Owner drags {string} by its handle {int} pixels left and {int} pixels up',
	async (world: World, name: string, left: number, up: number) => {
		const handle = handleOf(world, name);
		await expect.element(handle).toBeVisible();
		await commands.dragBy(handle.selector, -left, -up);
	}
);

When(
	'the Owner flicks {string} above {string} in one quick move',
	async (world: World, name: string, above: string) => {
		const handle = handleOf(world, name);
		await expect.element(handle).toBeVisible();
		const from = middleOf(boxOf(handle.element()));
		await commands.dragBy(
			handle.selector,
			0,
			boxOf(rowOf(world, above).element()).top + 8 - from,
			1
		);
	}
);

When('the Owner goes Back before the finger lifts', async (world: World) => {
	await back();
	world.holding = false;
	await releasePress();
});

When('the browser cancels the touch', async (world: World) => {
	world.touching = false;
	await commands.touchCancel();
});

When(
	'the Owner moves the pointer to the bottom of the list without pressing',
	async (world: World) => {
		const list = boxOf(listOf(world).element());
		await commands.mouseMoveTo(list.x + 20, list.bottom - 4);
		await twoFrames();
	}
);

When('the Owner clicks off the rows', async (world: World) => {
	await userEvent.click(main(world).getByRole('heading', { level: 1 }));
	await twoFrames();
});

When('the Owner moves {string} down from its menu', async (world: World, name: string) => {
	slowRowMoves();
	world.start = boxOf(rowOf(world, name).element()).top;
	await rowOf(world, name)
		.getByRole('button', { name: `More actions for ${name}`, exact: true })
		.click();
	await world.screen.getByRole('menuitem', { name: 'Move down', exact: true }).click();
});

Then(
	'the bottom of {string} shows at the bottom of the list',
	async (world: World, name: string) => {
		const row = rowOf(world, name).element();
		await expect
			.poll(() => boxOf(row).bottom)
			.toBeCloseTo(boxOf(listOf(world).element()).bottom, 0);
	}
);

Then('the top of {string} shows at the top of the list', async (world: World, name: string) => {
	const row = rowOf(world, name).element();
	await expect.poll(() => boxOf(row).top).toBeCloseTo(boxOf(listOf(world).element()).top, 0);
});

Then(
	'no row is swiped, no text is selected, and {string} still holds {int} rows',
	async (world: World, day: string, count: number) => {
		expect(day).toBe(world.day);
		expect(getSelection()?.toString()).toBe('');
		await new Promise((resolve) => setTimeout(resolve, 300));
		expect(rowTexts(world)).toHaveLength(count);
		for (const row of listOf(world).element().querySelectorAll('li'))
			expect(boxOf(row).left).toBe(boxOf(listOf(world).element()).left);
	}
);

Then('the rows still read {string}, {string}, {string}', (world: World, ...names: string[]) => {
	expect(rowTexts(world)).toEqual(names.map((name): unknown => expect.stringContaining(name)));
});

Then(
	'{string} keeps {string}, {string}, {string} in that order',
	async (world: World, day: string, ...names: string[]) => {
		expect(day).toBe(world.day);
		await new Promise((resolve) => setTimeout(resolve, 300));
		expect(await savedNames(world)).toEqual(names);
	}
);

Then(
	'the page scrolls down until the end of the list shows at the bottom edge',
	async (world: World) => {
		await expect.poll(() => pageScroll().scrollTop).toBeGreaterThan(world.scrolled + 400);
		await scrollEnds();
		const bottom = boxOf(pageScroll()).bottom;
		expect(boxOf(listOf(world).element()).bottom).toBeGreaterThan(bottom - 16);
		expect(boxOf(listOf(world).element()).bottom).toBeLessThanOrEqual(bottom + 1);
	}
);

Then('the page scrolls up until the top of the list shows under the tabs', async (world: World) => {
	await expect.poll(() => pageScroll().scrollTop).toBeLessThan(world.scrolled - 150);
	await scrollEnds();
	const tabs = boxOf(tabsOf(world)).bottom;
	expect(boxOf(listOf(world).element()).top).toBeGreaterThanOrEqual(tabs - 1);
	expect(boxOf(listOf(world).element()).top).toBeLessThan(tabs + 16);
	expect(pageScroll().scrollTop).toBeGreaterThan(16);
});

Then(
	'{string} slides down below {string}, not jumps',
	async (world: World, name: string, other: string) => {
		const row = rowOf(world, name).element();
		const end = world.start + boxOf(rowOf(world, other).element()).height;
		const tops: number[] = [];
		await expect
			.poll(
				async () => {
					await nextFrame();
					tops.push(boxOf(row).top);
					return tops.at(-1);
				},
				{ timeout: 4000 }
			)
			.toBeCloseTo(end, 0);
		expect(tops.some((top) => top > world.start + 4 && top < end - 4)).toBe(true);
	}
);
