import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import {
	wcagBoundaryContrastOnBackground,
	wcagTextContrastOnBackground
} from '../testing/contrast.js';
import ExerciseDialog from './ExerciseDialog.svelte';
import type { MuscleKey } from './muscles.js';

interface World {
	screen: RenderResult<typeof ExerciseDialog>;
}

const loggedAs = (world: World, option: string) =>
	world.screen
		.getByRole('group', { name: 'Logged as' })
		.getByRole('button', { name: option, exact: true });

const shapeOf = (element: Element) => {
	const style = getComputedStyle(element);
	return [
		style.borderTopLeftRadius,
		style.borderTopRightRadius,
		style.borderBottomRightRadius,
		style.borderBottomLeftRadius
	].join(' ');
};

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
				archived: false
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
				archived: false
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
			if (!text[at]!.trim()) continue;
			const range = document.createRange();
			range.setStart(node, at);
			range.setEnd(node, at + 1);
			rects.push({ char: text[at]!, rect: range.getBoundingClientRect() });
		}
	}
	return rects;
};

Then(
	'the › of the secondary Muscles sits beside the text, not on a line of its own',
	async (world: World) => {
		const button = world.screen.getByRole('button', { name: /^Secondary muscle/ });
		await expect.element(button).toBeVisible();
		const value = button.element().querySelector('.label + span')!;
		const glyphs = glyphRects(value);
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
	const button = world.screen.getByRole('button', { name: /^Secondary muscle/ });
	await expect.element(button).toBeVisible();
	const value = button.element().querySelector('.label + span');
	expect(value?.textContent?.trim()).toBe(text);
});

Then(
	'the secondary Muscles show {string} with a contrast of at least 4.5:1',
	async (world: World, text: string) => {
		const button = world.screen.getByRole('button', { name: /^Secondary muscle/ });
		await expect.element(button).toBeVisible();
		const value = [...button.element().querySelectorAll('span')].find(
			(span) => span.textContent?.trim() === `${text} ›`
		);
		expect(value, `"${text} ›" in the button`).toBeDefined();
		expect(wcagTextContrastOnBackground(value!)).toBeGreaterThanOrEqual(4.5);
	}
);

When('the Owner taps {string} in Logged as', async (world: World, option: string) => {
	await loggedAs(world, option).click();
});

Then(
	'{string} is pressed, with a different shape from {string}',
	async (world: World, pressed: string, other: string) => {
		await expect.element(loggedAs(world, pressed)).toHaveAttribute('aria-pressed', 'true');
		await expect.element(loggedAs(world, other)).toHaveAttribute('aria-pressed', 'false');
		expect(shapeOf(loggedAs(world, pressed).element())).not.toBe(
			shapeOf(loggedAs(world, other).element())
		);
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
			).toBeGreaterThanOrEqual(3);
		}
	}
);
