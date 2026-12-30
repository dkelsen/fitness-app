import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import {
	WCAG_MIN_BOUNDARY_CONTRAST,
	WCAG_MIN_TEXT_CONTRAST,
	wcagBoundaryContrastOnBackground,
	wcagContrast,
	wcagTextContrastOnBackground
} from '../testing/contrast.js';
import { loggedAs, type ExerciseSheetWorld } from '../testing/exercise-sheet-screen.js';
import { page as router } from '../testing/fake-router.svelte.js';
import { colorOf } from '../testing/measure.js';
import ExerciseDialog from './ExerciseDialog.svelte';
import type { Exercise } from './exercises.js';
import type { MuscleKey } from './muscles.js';

const save = () => Promise.resolve(undefined);

const chestExercise = (id: string, name: string): Exercise => ({
	id,
	name,
	primaryMuscle: 'chest',
	secondaryMuscles: [],
	timed: false,
	archived: false,
	note: ''
});

async function editNextTo(name: string, other: string) {
	router.state = { sheets: ['exercise-edit'] };
	const editing = chestExercise('edited', name);
	const screen = await render(ExerciseDialog, {
		editing,
		exercises: [chestExercise('other', other), editing],
		onsave: save
	});
	return { screen } as ExerciseSheetWorld;
}

async function editWithSecondary(name: string, secondaryMuscles: MuscleKey[]) {
	const screen = await render(ExerciseDialog, {
		editing: {
			...chestExercise('look-secondary', name),
			primaryMuscle: 'upper-back',
			secondaryMuscles
		},
		exercises: [],
		onsave: save
	});
	return { screen } as ExerciseSheetWorld;
}

async function addForm() {
	const screen = await render(ExerciseDialog, { exercises: [], onsave: save });
	return { screen } as ExerciseSheetWorld;
}

const nameField = (world: ExerciseSheetWorld) =>
	world.screen.getByRole('textbox', { name: 'Name' });

async function saveWithNoName(world: ExerciseSheetWorld) {
	await world.screen.getByRole('button', { name: 'Save', exact: true }).click();
	await expect.element(nameField(world)).toHaveAttribute('aria-invalid', 'true');
}

const secondaryMuscles = (world: ExerciseSheetWorld) =>
	world.screen.getByRole('button', { name: /^Secondary Muscle/ });

const secondaryValue = (world: ExerciseSheetWorld, text: string | RegExp = /\S ›$/) =>
	secondaryMuscles(world).getByText(text, { exact: true });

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

const expectBorder = (element: Element, width: number, colour: string) => {
	const style = getComputedStyle(element);
	expect([style.borderTopWidth, style.borderTopColor]).toEqual([`${width}px`, colour]);
};

const textBoxWithoutPadding = (element: HTMLElement) => {
	const box = element.getBoundingClientRect();
	const style = getComputedStyle(element);
	return {
		top: box.top + parseFloat(style.paddingTop),
		bottom: box.bottom - parseFloat(style.paddingBottom)
	};
};

const primaryRow = (world: ExerciseSheetWorld) =>
	world.screen.getByRole('button', { name: /^Primary Muscle/ }).element() as HTMLElement;

const errorBox = async (world: ExerciseSheetWorld, text: string) => {
	const error = world.screen.getByRole('alert').filter({ hasText: text });
	await expect.element(error).toBeVisible();
	return textBoxWithoutPadding(error.element() as HTMLElement);
};

it('"None" for the secondary Muscles has text contrast', async () => {
	const world = await editNextTo('Look Pulldown', 'Look Row');
	const value = secondaryValue(world, 'None ›');
	await expect.element(value).toBeVisible();
	expect(wcagTextContrastOnBackground(value.element())).toBeGreaterThanOrEqual(
		WCAG_MIN_TEXT_CONTRAST
	);
});

it('The Logged as choice shows by a check mark, not by colour only', async () => {
	const world = await editNextTo('Look Pulldown', 'Look Row');
	const expectChecked = async (pressed: string, other: string) => {
		await expect.element(loggedAs(world, pressed)).toHaveAttribute('aria-pressed', 'true');
		await expect.element(loggedAs(world, other)).toHaveAttribute('aria-pressed', 'false');
		expect(loggedAs(world, pressed).element().querySelector('svg')).not.toBeNull();
		expect(loggedAs(world, other).element().querySelector('svg')).toBeNull();
	};
	await expectChecked('Weight × reps', 'Seconds held');

	await loggedAs(world, 'Seconds held').click();

	await expectChecked('Seconds held', 'Weight × reps');
});

it('The secondary Muscles are separated as on the Exercise page', async () => {
	const world = await editWithSecondary('Look Pulldown', ['lats', 'lower-back']);

	await expect.element(secondaryValue(world, 'Lats · Lower back ›')).toBeVisible();
});

it('A long secondary Muscles value keeps the › beside the text', async () => {
	const world = await editWithSecondary('Look Pulldown', [
		'chest',
		'upper-chest',
		'lats',
		'upper-back',
		'traps'
	]);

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
});

it('Each Logged as button has a boundary that can be seen on the sheet', async () => {
	const world = await editNextTo('Look Pulldown', 'Look Row');

	for (const option of ['Weight × reps', 'Seconds held']) {
		await expect.element(loggedAs(world, option)).toBeVisible();
		expect(
			wcagBoundaryContrastOnBackground(loggedAs(world, option).element()),
			option
		).toBeGreaterThanOrEqual(WCAG_MIN_BOUNDARY_CONTRAST);
	}
});

it('The Name placeholder has text contrast', async () => {
	const world = await addForm();

	const field = nameField(world);
	await expect.element(field).toHaveAttribute('placeholder', 'e.g. Belt Squat');
	const color = getComputedStyle(field.element(), '::placeholder').color;
	const background = getComputedStyle(field.element()).backgroundColor;
	expect(wcagContrast(color, background)).toBeGreaterThanOrEqual(WCAG_MIN_TEXT_CONTRAST);
});

it('The Name field has an outline that can be seen on the sheet', async () => {
	const world = await addForm();

	await expect.element(nameField(world)).toBeVisible();
	expect(wcagBoundaryContrastOnBackground(nameField(world).element())).toBeGreaterThanOrEqual(
		WCAG_MIN_BOUNDARY_CONTRAST
	);
});

it('An invalid Name field shows its focus with a 2 px danger border', async () => {
	const world = await addForm();

	await saveWithNoName(world);

	await expect.element(nameField(world)).toHaveFocus();
	expectBorder(nameField(world).element(), 2, 'rgb(255, 93, 93)');
	(nameField(world).element() as HTMLElement).blur();
	expectBorder(nameField(world).element(), 1, 'rgb(255, 93, 93)');
});

it('"Pick one" for the primary Muscle is a muted placeholder, like "None", not an accent', async () => {
	const world = await addForm();

	const primary = world.screen
		.getByRole('button', { name: /^Primary Muscle/ })
		.getByText('Pick one ›', { exact: true });
	await expect.element(primary).toBeVisible();
	const secondary = secondaryValue(world, 'None ›');
	await expect.element(secondary).toBeVisible();
	expect(colorOf(primary.element())).toBe(colorOf(secondary.element()));
});

it("The primary Muscle error sits close under its row, with the row's normal space above the divider", async () => {
	const world = await addForm();

	await saveWithNoName(world);

	const gap =
		(await errorBox(world, 'Pick a primary Muscle.')).top -
		textBoxWithoutPadding(primaryRow(world)).bottom;
	expect(gap).toBeGreaterThanOrEqual(0);
	expect(gap).toBeLessThanOrEqual(8);
	const secondary = secondaryMuscles(world).element() as HTMLElement;
	expect(getComputedStyle(secondary).borderTopWidth).toBe('1px');
	const error = await errorBox(world, 'Pick a primary Muscle.');
	const normal = parseFloat(getComputedStyle(secondary).paddingBottom);
	expect(secondary.getBoundingClientRect().top - error.bottom).toBeCloseTo(normal, 0);
});
