import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { commands } from 'vitest/browser';
import { devicePrograms } from '#lib/device-store.js';
import { boxOf, middleOf, nextFrame, twoFrames } from '#lib/testing/measure.js';
import { holdPress, releasePress } from '../testing/press.js';
import {
	givenDayHolding,
	main,
	openProgramPage,
	rowOf,
	rowTexts,
	type ProgramScreen
} from '../testing/program-screen.js';

type World = ProgramScreen & { start: number; pointerY: number; scrolled: number };

const handleOf = (world: World, name: string) =>
	rowOf(world, name).getByRole('button', { name: `Reorder ${name}`, exact: true });

const listOf = (world: World) =>
	main(world).getByRole('list', { name: `Exercises in ${world.day}` });

const pageScroll = (): HTMLElement => {
	const scroller = document.getElementById('page-scroll');
	if (!scroller) throw new Error('no page scroller');
	return scroller;
};

async function hold(world: World, name: string) {
	const handle = handleOf(world, name);
	await expect.element(handle).toBeVisible();
	world.start = boxOf(rowOf(world, name).element()).top;
	world.pointerY = middleOf(boxOf(handle.element()));
	await holdPress(handle);
}

async function letGo(world: World) {
	await releasePress();
	await saved(world);
}

async function saved(world: World) {
	const programs = await devicePrograms();
	const [day] = (await programs.workoutDays(world.programId)).filter(
		(shown) => shown.name === world.day
	);
	await expect
		.poll(async () => {
			const names = (await programs.prescriptions(day.id)).map((held) => held.exercise);
			return rowTexts(world).every((text, at) => text.includes(names[at]));
		})
		.toBe(true);
}

async function dragOnto(world: World, name: string, other: string, edge: 'top' | 'bottom') {
	const handle = handleOf(world, name);
	await expect.element(handle).toBeVisible();
	const from = middleOf(boxOf(handle.element()));
	const to = boxOf(rowOf(world, other).element());
	const y = edge === 'top' ? to.top + 8 : to.bottom - 8;
	await commands.dragBy(handle.selector, 0, y - from);
	await expect
		.poll(() => rowTexts(world).findIndex((text) => text.includes(name)))
		.toBe(rowTexts(world).findIndex((text) => text.includes(other)) + (edge === 'top' ? -1 : 1));
	await saved(world);
}

async function moveFingerTo(world: World, y: number) {
	await commands.moveHeldBy(y - world.pointerY);
	world.pointerY = y;
}

function inFront(world: World, name: string, y: number): boolean {
	const row = rowOf(world, name).element();
	const box = boxOf(row);
	const hit = document.elementFromPoint(box.x + box.width / 2, y);
	return !!hit && row.contains(hit);
}

function firesAt(target: EventTarget, type: string, x: number, y: number) {
	target.dispatchEvent(
		new PointerEvent(type, {
			bubbles: true,
			cancelable: true,
			clientX: x,
			clientY: y,
			button: 0,
			isPrimary: true
		})
	);
}

Given(
	'the Workout Day {string} holds {int} Exercises',
	async (world: World, day: string, count: number) => {
		const names = Array.from(
			{ length: count },
			(_, at) => `Drag Exercise ${String(at + 1).padStart(2, '0')}`
		);
		await givenDayHolding(world, day, names);
		await openProgramPage(world);
	}
);

Given(
	'the Workout Day {string} holds {int} Exercises, scrolled to the end',
	async (world: World, day: string, count: number) => {
		const names = Array.from(
			{ length: count },
			(_, at) => `Drag Exercise ${String(at + 1).padStart(2, '0')}`
		);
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

Given(
	'the Owner has dragged {string} below {string}',
	(world: World, name: string, other: string) => dragOnto(world, name, other, 'bottom')
);

When(
	'the Owner holds {string} by its handle {int} pixels higher',
	async (world: World, name: string, pixels: number) => {
		await hold(world, name);
		await moveFingerTo(world, world.pointerY - pixels);
	}
);

When(
	'the Owner holds {string} by its handle {int} pixels lower',
	async (world: World, name: string, pixels: number) => {
		const row = rowOf(world, name).element();
		await expect.poll(() => row.getAnimations().length).toBe(0);
		await new Promise((resolve) => setTimeout(resolve, 600));
		await hold(world, name);
		await moveFingerTo(world, world.pointerY + pixels);
	}
);

Then(
	'{string} shows {int} pixels higher, in front of {string}',
	async (world: World, name: string, pixels: number, other: string) => {
		const row = rowOf(world, name).element();
		const wanted = world.start - pixels;
		await expect.poll(() => boxOf(row).top).toBeCloseTo(wanted, 0);
		for (let frame = 0; frame < 3; frame++) {
			await nextFrame();
			expect(boxOf(row).top).toBeCloseTo(wanted, 0);
		}
		expect(rowTexts(world)[1]).toContain(other);
		expect(inFront(world, name, boxOf(row).top + 4)).toBe(true);
		await letGo(world);
	}
);

Then(
	'{string} shows {int} pixels lower at once',
	async (world: World, name: string, pixels: number) => {
		const row = rowOf(world, name).element();
		await twoFrames();
		for (let frame = 0; frame < 3; frame++) {
			expect(boxOf(row).top).toBeCloseTo(world.start + pixels, 0);
			await nextFrame();
		}
		await letGo(world);
	}
);

Given(
	'the Owner holds {string} by its handle just above the middle of {string}',
	async (world: World, name: string, other: string) => {
		document.documentElement.style.setProperty('--motion-spatial-default', '1500ms');
		await hold(world, name);
		await moveFingerTo(world, middleOf(boxOf(rowOf(world, other).element())) - 8);
		await expect.poll(() => rowTexts(world)[2]).toContain(other);
	}
);

When(
	'the Owner moves the finger down {int} pixels while {string} slides',
	async (world: World, pixels: number, other: string) => {
		const row = rowOf(world, other).element();
		expect(row.getAnimations().length).toBeGreaterThan(0);
		await moveFingerTo(world, world.pointerY + pixels);
		await twoFrames();
		expect(row.getAnimations().length).toBeGreaterThan(0);
	}
);

Then(
	'the rows still read {string}, {string}, {string}',
	async (world: World, ...names: string[]) => {
		try {
			expect(rowTexts(world)).toEqual(names.map((name): unknown => expect.stringContaining(name)));
			await letGo(world);
		} finally {
			document.documentElement.style.removeProperty('--motion-spatial-default');
		}
	}
);

Then('{string} shows in front of {string}', async (world: World, name: string, other: string) => {
	const row = rowOf(world, name).element();
	await expect.poll(() => boxOf(row).top).toBeCloseTo(world.start + 30, 0);
	expect(rowTexts(world)[1]).toContain(other);
	expect(inFront(world, name, boxOf(row).bottom - 4)).toBe(true);
	await letGo(world);
});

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

Then(
	'the bottom of {string} shows at the bottom of the list',
	async (world: World, name: string) => {
		const row = rowOf(world, name).element();
		await expect.poll(() => rowTexts(world)[2]).toContain(name);
		await expect
			.poll(() => boxOf(row).bottom)
			.toBeCloseTo(boxOf(listOf(world).element()).bottom, 0);
		await letGo(world);
	}
);

Then('the top of {string} shows at the top of the list', async (world: World, name: string) => {
	const row = rowOf(world, name).element();
	await expect.poll(() => rowTexts(world)[0]).toContain(name);
	await expect.poll(() => boxOf(row).top).toBeCloseTo(boxOf(listOf(world).element()).top, 0);
	await letGo(world);
});

When(
	'the Owner drags {string} by its handle {int} pixels left and {int} pixels up',
	async (world: World, name: string, left: number, up: number) => {
		const handle = handleOf(world, name);
		await expect.element(handle).toBeVisible();
		await commands.dragBy(handle.selector, -left, -up);
	}
);

Then(
	'no row is swiped, no text is selected, and {string} still holds 3 rows',
	async (world: World, day: string) => {
		expect(day).toBe(world.day);
		expect(getSelection()?.toString()).toBe('');
		await new Promise((resolve) => setTimeout(resolve, 300));
		expect(rowTexts(world)).toHaveLength(3);
		expect(document.body.textContent).not.toContain('deleted');
		for (const row of listOf(world).element().querySelectorAll('li'))
			expect(boxOf(row).left).toBe(boxOf(listOf(world).element()).left);
	}
);

When(
	'the Owner flicks {string} above {string} in one quick move',
	async (world: World, name: string, above: string) => {
		const handle = handleOf(world, name);
		await expect.element(handle).toBeVisible();
		const from = boxOf(handle.element());
		const x = from.x + from.width / 2;
		const to = boxOf(rowOf(world, above).element()).top + 8;
		firesAt(handle.element(), 'pointerdown', x, middleOf(from));
		firesAt(window, 'pointermove', x, to);
		firesAt(window, 'pointerup', x, to);
	}
);

Given(
	'the Owner holds {string} by its handle above {string}',
	async (world: World, name: string, above: string) => {
		await hold(world, name);
		await moveFingerTo(world, boxOf(rowOf(world, above).element()).top + 8);
		await expect.poll(() => rowTexts(world)[0]).toContain(name);
	}
);

When('Back comes before the finger lifts', async () => {
	dispatchEvent(new PopStateEvent('popstate'));
	await releasePress();
});

When('a cancel of the finger comes before the finger lifts', async () => {
	firesAt(window, 'pointercancel', 0, 0);
	await releasePress();
});

When(
	'the Owner moves the pointer to the bottom of the list without pressing',
	async (world: World) => {
		const list = boxOf(listOf(world).element());
		firesAt(window, 'pointermove', list.x + 20, list.bottom - 4);
		await twoFrames();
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

async function scrollEnds(): Promise<void> {
	let last = -1;
	await expect
		.poll(
			async () => {
				const before = last;
				await new Promise((resolve) => setTimeout(resolve, 150));
				last = pageScroll().scrollTop;
				return last === before;
			},
			{ timeout: 10000 }
		)
		.toBe(true);
}

Then(
	'the page scrolls down until the end of the list shows at the bottom edge',
	async (world: World) => {
		await expect.poll(() => pageScroll().scrollTop).toBeGreaterThan(world.scrolled + 400);
		await scrollEnds();
		const bottom = boxOf(pageScroll()).bottom;
		expect(boxOf(listOf(world).element()).bottom).toBeGreaterThan(bottom - 16);
		expect(boxOf(listOf(world).element()).bottom).toBeLessThanOrEqual(bottom + 1);
		await letGo(world);
	}
);

When(
	'the Owner holds {string} by its handle just under the tabs',
	async (world: World, name: string) => {
		await hold(world, name);
		world.scrolled = pageScroll().scrollTop;
		const tabs = main(world).getByRole('tablist', { name: 'Workout Days' }).element();
		await moveFingerTo(world, boxOf(tabs).bottom + 8);
	}
);

Then('the page scrolls up until the top of the list shows under the tabs', async (world: World) => {
	await expect.poll(() => pageScroll().scrollTop).toBeLessThan(world.scrolled - 150);
	await scrollEnds();
	const tabs = boxOf(main(world).getByRole('tablist', { name: 'Workout Days' }).element()).bottom;
	expect(boxOf(listOf(world).element()).top).toBeGreaterThanOrEqual(tabs - 1);
	expect(boxOf(listOf(world).element()).top).toBeLessThan(tabs + 16);
	expect(pageScroll().scrollTop).toBeGreaterThan(16);
	await letGo(world);
});

When('the Owner moves {string} down from its menu', async (world: World, name: string) => {
	document.documentElement.style.setProperty('--motion-spatial-default', '1500ms');
	world.start = boxOf(rowOf(world, name).element()).top;
	await rowOf(world, name)
		.getByRole('button', { name: `More actions for ${name}`, exact: true })
		.click();
	await world.screen.getByRole('menuitem', { name: 'Move down', exact: true }).click();
});

Then('{string} slides down to its new place, not jumps', async (world: World, name: string) => {
	try {
		const row = rowOf(world, name).element();
		const end = world.start + boxOf(rowOf(world, 'Cable Fly').element()).height;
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
	} finally {
		document.documentElement.style.removeProperty('--motion-spatial-default');
	}
});
