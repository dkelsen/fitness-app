import { afterEach, beforeEach, expect, it } from 'vitest';
import { commands } from 'vitest/browser';
import { boxOf, middleOf } from '../testing/measure.js';
import {
	lines,
	link,
	more,
	renderList,
	renderRow,
	renderRowWithoutMuscle,
	rowOf,
	rowsUnderB,
	type RowLayoutWorld
} from '../testing/row-layout-screen.js';

const world: RowLayoutWorld = {};

beforeEach(() => commands.emulateMotion('reduce'));
afterEach(() => world.margins?.remove());

const borders = (row: Element) => {
	const style = getComputedStyle(row);
	return [parseFloat(style.borderTopWidth), parseFloat(style.borderBottomWidth)];
};

const centreGap = () =>
	Math.abs(middleOf(boxOf(link().element())) - middleOf(boxOf(more().element())));

it('In a lettered list, dividers go between rows only', async () => {
	await renderList(world, ['Barbell Curl', 'Barbell Row', 'Bench Dip']);
	const rows = rowsUnderB();

	expect(rows.length).toBe(3);
	expect(borders(rows[0])).toEqual([0, 0]);
	expect(borders(rows.at(-1)!)[1]).toBe(0);
	for (const row of rows.slice(1)) expect(borders(row)[0]).toBe(1);
});

it('A row of two lines shows the name, the Muscle under it, and ⋮ centred', async () => {
	await renderRow(world, 'Row Press', 'Quads');

	const { name, support } = lines();
	expect(name.height).toBeLessThan(30);
	expect(support.y).toBeGreaterThanOrEqual(name.y + name.height - 1);
	expect(Math.abs(support.x - name.x)).toBeLessThanOrEqual(1);
	expect(centreGap()).toBeLessThanOrEqual(2);
});

it('A row of three lines (a name that wraps, then the Muscle) keeps ⋮ centred', async () => {
	await renderRow(world, 'Barbell Close-Grip Bench Press With A Long Pause Wrap', 'Quads');

	const { name, support } = lines();
	expect(name.height).toBeGreaterThan(30);
	expect(support.y).toBeGreaterThanOrEqual(name.y + name.height - 1);
	expect(Math.abs(support.x - name.x)).toBeLessThanOrEqual(1);
	expect(boxOf(link().element()).height).toBeGreaterThanOrEqual(88);
	expect(centreGap()).toBeLessThanOrEqual(1);
});

it('A row runs edge to edge on the page background, and its text keeps the page margin', async () => {
	await renderRow(world, 'Edge Press', 'Quads');

	const row = boxOf(rowOf());
	const pageBox = boxOf(world.margins!);
	expect(row.left).toBe(pageBox.left);
	expect(row.right).toBe(pageBox.right);
	const name = boxOf(link().element().children[0]);
	expect(name.left - boxOf(world.margins!).left).toBe(24);
	const front = link().element().closest('[role="presentation"]')!;
	expect(getComputedStyle(front).backgroundColor).toBe('rgb(14, 15, 17)');
});

it('A row of two lines is 72 px tall, and a row of one line 56 px', async () => {
	await renderRow(world, 'Tall Press', 'Quads');
	await expect.poll(() => boxOf(rowOf()).height).toBe(72);

	await renderRowWithoutMuscle(world, 'Short Press');
	await expect.poll(() => boxOf(rowOf()).height).toBe(56);
});
