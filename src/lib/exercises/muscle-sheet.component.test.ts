import { expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { useFullMotion } from '../testing/full-motion.js';
import { colorOf } from '../testing/measure.js';
import {
	checkbox,
	choices,
	closed,
	doneButton,
	edit,
	expectPickedInView,
	openSheet,
	pickPrimaryAtOnce,
	pickRow,
	radio,
	sheet,
	type MuscleSheetWorld,
	type Which
} from '../testing/muscle-sheet-screen.js';
import { expectStateLayer, holdPress } from '../testing/press.js';
import type { MuscleKey } from './muscles.js';

async function editing(name: string, primary?: MuscleKey, secondary?: MuscleKey[]) {
	const world = {} as MuscleSheetWorld;
	await edit(world, name, primary, secondary);
	return world;
}

const subheader = (world: MuscleSheetWorld, which: Which) =>
	choices(world, which).element().querySelector('[aria-hidden="true"]')!;
const rowOf = (world: MuscleSheetWorld, name: string) =>
	checkbox(world, name).element().closest('label')!;

async function expectInMiddle(world: MuscleSheetWorld, name: string) {
	const list = choices(world, 'primary').element();
	const row = radio(world, name).element().closest('label')!;
	const middleOffset = () => {
		const scroller = list.parentElement!.getBoundingClientRect();
		const top = list.previousElementSibling!.getBoundingClientRect().bottom;
		const bottom = Math.min(scroller.bottom, innerHeight);
		const box = row.getBoundingClientRect();
		return Math.abs(box.top + box.height / 2 - (top + bottom) / 2);
	};
	await expect.poll(middleOffset).toBeLessThanOrEqual(row.getBoundingClientRect().height / 2);
}

const afterPaint = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

function frameOf(world: MuscleSheetWorld, which: Which) {
	const list = choices(world, which).element();
	const scroller = list.parentElement!;
	const box = scroller.getBoundingClientRect();
	const top = list.previousElementSibling!.getBoundingClientRect().bottom;
	const middle = (top + box.bottom) / 2;
	const sheetBox = sheet(world, which).element().getBoundingClientRect();
	const fromMiddle: Record<string, number> = {};
	const inSheet: Record<string, number> = {};
	let rowHeight = 0;
	for (const row of list.querySelectorAll('label')) {
		const rect = row.getBoundingClientRect();
		fromMiddle[row.textContent.trim()] = Math.abs(rect.top + rect.height / 2 - middle);
		inSheet[row.textContent.trim()] = rect.top - sheetBox.top;
		rowHeight = rect.height;
	}
	const atEnd = scroller.scrollTop >= scroller.scrollHeight - scroller.clientHeight - 1;
	return { fromMiddle, rowHeight, atEnd, inSheet, sheetHeight: sheetBox.height };
}

async function openAndWatchFrames(world: MuscleSheetWorld, which: Which) {
	pickRow(world, which)
		.element()
		.dispatchEvent(new MouseEvent('click', { bubbles: true }));
	while (!sheet(world, which).query()) await afterPaint();
	const frames: ReturnType<typeof frameOf>[] = [];
	const start = performance.now();
	const moving = () => sheet(world, which).element().getAnimations({ subtree: true }).length > 0;
	while (
		performance.now() - start < 1000 ||
		(performance.now() - start < 2000 && (moving() || frames.length <= 10))
	) {
		frames.push(frameOf(world, which));
		await afterPaint();
	}
	return frames;
}

function expectMiddleInEachFrame(frames: ReturnType<typeof frameOf>[], name: string) {
	expect(frames.length).toBeGreaterThan(10);
	for (const frame of frames) {
		if (frame.atEnd) continue;
		expect(frame.fromMiddle[name]).toBeLessThanOrEqual(frame.rowHeight / 2);
	}
}

function expectNoSidewaysScroll(world: MuscleSheetWorld, which: Which) {
	const list = choices(world, which).element();
	const scroller = list.parentElement!;
	expect(scroller.scrollWidth).toBe(scroller.clientWidth);
	const done = doneButton(world, which).element();
	expect(
		Math.abs(done.getBoundingClientRect().right - list.getBoundingClientRect().right)
	).toBeLessThanOrEqual(1);
	const style = getComputedStyle(done);
	expect(parseFloat(style.paddingLeft)).toBeGreaterThan(0);
	expect(style.paddingRight).toBe(style.paddingLeft);
}

it('The primary Muscle "Quads" is at 38% in the secondary sheet, and subheaders stand apart', async () => {
	const world = await editing('Split Squat', 'quads');

	await openSheet(world, 'secondary');

	await expect.element(checkbox(world, 'Quads')).toBeDisabled();
	expect(getComputedStyle(rowOf(world, 'Quads').querySelector('span')!).opacity).toBe('0.38');
	const subheaderColor = colorOf(subheader(world, 'secondary'));
	expect(subheaderColor).not.toBe(colorOf(rowOf(world, 'Glutes')));
	expect(subheaderColor).not.toBe(colorOf(rowOf(world, 'Quads')));
	await userEvent.keyboard('{Escape}');
	await closed(world, 'secondary');
	await openSheet(world, 'primary');
	expect(colorOf(subheader(world, 'primary'))).toBe(subheaderColor);
});

it('In a Muscle sheet, dividers go between Muscles only, not next to a group subheader', async () => {
	const world = await editing('Hip Thrust');

	await openSheet(world, 'primary');

	const items = [...choices(world, 'primary').element().children].map((item) => ({
		subheader: item.getAttribute('aria-hidden') === 'true',
		top: parseFloat(getComputedStyle(item).borderTopWidth),
		bottom: parseFloat(getComputedStyle(item).borderBottomWidth)
	}));
	expect(items.length).toBeGreaterThan(20);
	items.forEach((item, i) => {
		const previous = items[i - 1];
		expect(item.bottom, `item ${i}`).toBe(0);
		expect(item.top, `item ${i}`).toBe(!item.subheader && previous && !previous.subheader ? 1 : 0);
	});
});

it("A Muscle sheet can't scroll sideways, and Done ends at the list's right edge with equal padding on each side", async () => {
	const world = await editing('Hip Thrust');

	await openSheet(world, 'primary');

	expectNoSidewaysScroll(world, 'primary');
	await userEvent.keyboard('{Escape}');
	await openSheet(world, 'secondary');
	expectNoSidewaysScroll(world, 'secondary');
});

it('Done in a Muscle sheet shows a state layer while it is pressed', async () => {
	const world = await editing('Hip Thrust');
	await openSheet(world, 'primary');

	const press = holdPress(doneButton(world, 'primary'));

	await expectStateLayer(doneButton(world, 'primary').element(), press);
});

it("The focus ring of a Muscle the arrow keys moved to is whole, inside the sheet's scroll box", async () => {
	const world = await editing('Calf Raise');
	await pickPrimaryAtOnce(world, 'Glutes');
	await openSheet(world, 'primary');
	radio(world, 'Glutes').element().focus();
	await expect.element(radio(world, 'Glutes')).toHaveFocus();

	await userEvent.keyboard('{ArrowDown}');

	const input = radio(world, 'Calves');
	await expect.element(input).toHaveFocus();
	const scroller = choices(world, 'primary').element().parentElement!;
	const box = scroller.getBoundingClientRect();
	const ringed = [input.element(), input.element().closest('label')!].filter(
		(element) => getComputedStyle(element).outlineStyle !== 'none'
	);
	expect(ringed.length).toBeGreaterThan(0);
	for (const element of ringed) {
		const style = getComputedStyle(element);
		const reach = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
		const rect = element.getBoundingClientRect();
		expect(rect.left - reach).toBeGreaterThanOrEqual(box.left + scroller.clientLeft);
		expect(rect.right + reach).toBeLessThanOrEqual(
			box.left + scroller.clientLeft + scroller.clientWidth
		);
	}
});

it('The primary Muscle sheet opens scrolled so the picked Muscle "Calves" is in view', async () => {
	const world = await editing('Calf Raise', 'calves');

	await openSheet(world, 'primary');

	await expectPickedInView(world, 'Calves');
	await expectInMiddle(world, 'Calves');
});

it('With motion on, the primary Muscle sheet opens again scrolled so the picked Muscle "Calves" is in view', async () => {
	await useFullMotion();
	const world = await editing('Calf Raise');
	await pickPrimaryAtOnce(world, 'Calves');

	await openSheet(world, 'primary');

	await expectPickedInView(world, 'Calves');
	await expectInMiddle(world, 'Calves');
});

it('With motion on, the primary Muscle sheet slides up with the picked Muscle "Calves" already in the middle, and the list does not jump', async () => {
	await useFullMotion();
	const world = await editing('Calf Raise', 'calves');

	const frames = await openAndWatchFrames(world, 'primary');

	expectMiddleInEachFrame(frames, 'Calves');
});

it('With motion on, the secondary Muscle sheet slides up with the first ticked Muscle "Glutes" already in the middle', async () => {
	await useFullMotion();
	const world = await editing('Squat', 'quads', ['glutes', 'adductors']);

	const frames = await openAndWatchFrames(world, 'secondary');

	expectMiddleInEachFrame(frames, 'Glutes');
});

it('With motion on, the picked Muscle "Calves" does not move inside the primary Muscle sheet while it slides up', async () => {
	await useFullMotion();
	const world = await editing('Calf Raise', 'calves');

	const frames = await openAndWatchFrames(world, 'primary');

	expect(frames.length).toBeGreaterThan(10);
	const [first] = frames;
	for (const frame of frames) {
		expect(Math.abs(frame.inSheet['Calves'] - first.inSheet['Calves'])).toBeLessThanOrEqual(1);
		expect(Math.abs(frame.sheetHeight - first.sheetHeight)).toBeLessThanOrEqual(1);
	}
});
