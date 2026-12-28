import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import {
	WCAG_MIN_BOUNDARY_CONTRAST,
	WCAG_MIN_TEXT_CONTRAST,
	wcagBoundaryContrastOnBackground,
	wcagContrast,
	wcagTextContrastOnBackground
} from '../testing/contrast.js';
import { colorOf } from '../testing/measure.js';
import ExerciseDialog from './ExerciseDialog.svelte';
import type { MuscleKey } from './muscles.js';

interface World {
	screen: RenderResult<typeof ExerciseDialog>;
}

const loggedAs = (world: World, option: string) =>
	world.screen
		.getByRole('group', { name: 'Logged as' })
		.getByRole('button', { name: option, exact: true });

const secondaryMuscles = (world: World) =>
	world.screen.getByRole('button', { name: /^Secondary Muscle/ });

const secondaryValue = (world: World, text: string | RegExp = /\S ›$/) =>
	secondaryMuscles(world).getByText(text, { exact: true });

Given(
	'the Owner edits {string} with the secondary Muscles {string} and {string}',
	async (world: World, name: string, first: string, second: string) => {
		world.screen = await render(ExerciseDialog, {
			editing: {
				id: 'look-secondary',
				name,
				primaryMuscle: 'upper-back',
				secondaryMuscles: [first as MuscleKey, second as MuscleKey],
				timed: false,
				archived: false,
				note: ''
			},
			exercises: [],
			onsave: () => Promise.resolve(undefined)
		});
	}
);

Given(
	'the Owner edits {string} with the secondary Muscles {string}, in one list',
	async (world: World, name: string, muscles: string) => {
		world.screen = await render(ExerciseDialog, {
			editing: {
				id: 'look-secondary-long',
				name,
				primaryMuscle: 'upper-back',
				secondaryMuscles: muscles.split(', ') as MuscleKey[],
				timed: false,
				archived: false,
				note: ''
			},
			exercises: [],
			onsave: () => Promise.resolve(undefined)
		});
	}
);

const glyphRects = (element: Element) => {
	const rects: { char: string; rect: DOMRect }[] = [];
	const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
	for (let node = walker.nextNode(); node; node = walker.nextNode()) {
		const text = node.textContent ?? '';
		for (let at = 0; at < text.length; at++) {
			if (!text[at].trim()) continue;
			const range = document.createRange();
			range.setStart(node, at);
			range.setEnd(node, at + 1);
			rects.push({ char: text[at], rect: range.getBoundingClientRect() });
		}
	}
	return rects;
};

Then(
	'the › of the secondary Muscles sits beside the text, not on a line of its own',
	async (world: World) => {
		const value = secondaryValue(world);
		await expect.element(value).toBeVisible();
		const glyphs = glyphRects(value.element());
		const chevron = glyphs.find((glyph) => glyph.char === '›')!.rect;
		const text = glyphs.filter((glyph) => glyph.char !== '›').map((glyph) => glyph.rect);
		expect(new Set(text.map((rect) => Math.round(rect.top))).size, 'text lines').toBeGreaterThan(1);
		const besideChevron = text.filter(
			(rect) => rect.top < chevron.bottom && rect.bottom > chevron.top
		);
		expect(besideChevron.length, 'letters on the line of the ›').toBeGreaterThan(0);
	}
);

Then('the secondary Muscles show {string}', async (world: World, text: string) => {
	await expect.element(secondaryValue(world, text)).toBeVisible();
});

Then(
	'the secondary Muscles show {string} with a contrast of at least 4.5:1',
	async (world: World, text: string) => {
		const value = secondaryValue(world, `${text} ›`);
		await expect.element(value).toBeVisible();
		expect(wcagTextContrastOnBackground(value.element())).toBeGreaterThanOrEqual(
			WCAG_MIN_TEXT_CONTRAST
		);
	}
);

When('the Owner taps {string} in Logged as', async (world: World, option: string) => {
	await loggedAs(world, option).click();
});

Then(
	'{string} is pressed, with a check mark that {string} has not',
	async (world: World, pressed: string, other: string) => {
		await expect.element(loggedAs(world, pressed)).toHaveAttribute('aria-pressed', 'true');
		await expect.element(loggedAs(world, other)).toHaveAttribute('aria-pressed', 'false');
		expect(loggedAs(world, pressed).element().querySelector('svg')).not.toBeNull();
		expect(loggedAs(world, other).element().querySelector('svg')).toBeNull();
	}
);

Then(
	'{string} and {string} in Logged as each have a boundary with a contrast of at least 3:1',
	async (world: World, first: string, second: string) => {
		for (const option of [first, second]) {
			await expect.element(loggedAs(world, option)).toBeVisible();
			expect(
				wcagBoundaryContrastOnBackground(loggedAs(world, option).element()),
				option
			).toBeGreaterThanOrEqual(WCAG_MIN_BOUNDARY_CONTRAST);
		}
	}
);

Given('the Owner opens the form to add an Exercise', async (world: World) => {
	world.screen = await render(ExerciseDialog, {
		exercises: [],
		onsave: () => Promise.resolve(undefined)
	});
});

Then(
	'the Name placeholder {string} has a contrast of at least 4.5:1',
	async (world: World, placeholder: string) => {
		const field = world.screen.getByRole('textbox', { name: 'Name' });
		await expect.element(field).toHaveAttribute('placeholder', placeholder);
		const color = getComputedStyle(field.element(), '::placeholder').color;
		const background = getComputedStyle(field.element()).backgroundColor;
		expect(wcagContrast(color, background)).toBeGreaterThanOrEqual(WCAG_MIN_TEXT_CONTRAST);
	}
);

const nameField = (world: World) => world.screen.getByRole('textbox', { name: 'Name' });

Then('the Name field has a boundary with a contrast of at least 3:1', async (world: World) => {
	await expect.element(nameField(world)).toBeVisible();
	expect(wcagBoundaryContrastOnBackground(nameField(world).element())).toBeGreaterThanOrEqual(
		WCAG_MIN_BOUNDARY_CONTRAST
	);
});

When('the Owner saves with no name', async (world: World) => {
	await world.screen.getByRole('button', { name: 'Save', exact: true }).click();
	await expect.element(nameField(world)).toHaveAttribute('aria-invalid', 'true');
});

When('the focus leaves the Name field', (world: World) => {
	(nameField(world).element() as HTMLElement).blur();
});

const expectBorder = (element: Element, width: number, colour: string) => {
	const style = getComputedStyle(element);
	expect([style.borderTopWidth, style.borderTopColor]).toEqual([`${width}px`, colour]);
};

Then(
	'the Name field has the focus, with a {int} px {string} border',
	async (world: World, width: number, colour: string) => {
		await expect.element(nameField(world)).toHaveFocus();
		expectBorder(nameField(world).element(), width, colour);
	}
);

Then(
	'the Name field has a {int} px {string} border',
	(world: World, width: number, colour: string) => {
		expectBorder(nameField(world).element(), width, colour);
	}
);

Then(
	'the primary Muscle shows {string} in the same colour as {string} for the secondary Muscles',
	async (world: World, placeholder: string, none: string) => {
		const primary = world.screen
			.getByRole('button', { name: /^Primary Muscle/ })
			.getByText(placeholder, { exact: true });
		await expect.element(primary).toBeVisible();
		const secondary = secondaryValue(world, none);
		await expect.element(secondary).toBeVisible();
		expect(colorOf(primary.element())).toBe(colorOf(secondary.element()));
	}
);

const textBoxWithoutPadding = (element: HTMLElement) => {
	const box = element.getBoundingClientRect();
	const style = getComputedStyle(element);
	return {
		top: box.top + parseFloat(style.paddingTop),
		bottom: box.bottom - parseFloat(style.paddingBottom)
	};
};

const primaryRow = (world: World) =>
	world.screen.getByRole('button', { name: /^Primary Muscle/ }).element() as HTMLElement;

const errorBox = async (world: World, text: string) => {
	const error = world.screen.getByRole('alert').filter({ hasText: text });
	await expect.element(error).toBeVisible();
	return textBoxWithoutPadding(error.element() as HTMLElement);
};

Then(
	'the error {string} is at most {int} px under the primary Muscle row',
	async (world: World, text: string, most: number) => {
		const gap = (await errorBox(world, text)).top - textBoxWithoutPadding(primaryRow(world)).bottom;
		expect(gap).toBeGreaterThanOrEqual(0);
		expect(gap).toBeLessThanOrEqual(most);
	}
);

Then(
	'the space from that error to the next divider is the normal bottom padding of a row',
	async (world: World) => {
		const secondary = secondaryMuscles(world).element() as HTMLElement;
		expect(getComputedStyle(secondary).borderTopWidth).toBe('1px');
		const error = await errorBox(world, 'Pick a primary Muscle.');
		const normal = parseFloat(getComputedStyle(secondary).paddingBottom);
		expect(secondary.getBoundingClientRect().top - error.bottom).toBeCloseTo(normal, 0);
	}
);
