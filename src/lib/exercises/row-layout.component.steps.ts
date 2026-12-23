import { After, Given, Then, When } from 'quickpickle';
import type { Component } from 'svelte';
import { expect } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import ExerciseRow from './ExerciseRow.svelte';
import type { Exercise } from './exercises.js';
import LetteredList from './LetteredList.svelte';
import type { MuscleKey } from './muscles.js';
import { boxOf, middleOf } from '#lib/testing/measure.js';

interface World {
	margins?: HTMLElement;
	rows: Element[];
	opened?: number;
}

After(async (world: World) => {
	await Promise.resolve(world.margins?.remove());
});

const exercise = (name: string, primaryMuscle: MuscleKey = 'biceps'): Exercise => ({
	id: `row-layout-${name}`,
	name,
	primaryMuscle,
	secondaryMuscles: [],
	timed: false,
	archived: false
});

function pageMargins(world: World): HTMLElement {
	world.margins = document.createElement('div');
	world.margins.style.padding = '0 var(--page-margin)';
	document.body.append(world.margins);
	return world.margins;
}

const more = () => page.getByRole('button', { name: /^More actions for/ });
const link = () => page.getByRole('link');
const lines = () => {
	const [name, support] = [...link().element().children];
	return { name: boxOf(name), support: boxOf(support) };
};

Given(
	'a lettered list of {string}, {string} and {string}, with the page margins',
	async (world: World, ...names: string[]) => {
		await render(
			LetteredList as Component<{ exercises: Exercise[] }>,
			{ exercises: names.map((name) => exercise(name)) },
			{ baseElement: pageMargins(world) }
		);
		await expect.element(page.getByRole('link', { name: /^Bench Dip/ })).toBeVisible();
		const section = page.getByRole('region', { name: 'B' }).element();
		world.rows = [...section.children].filter((child) => child.querySelector('a[href]'));
	}
);

const borders = (row: Element) => {
	const style = getComputedStyle(row);
	return [parseFloat(style.borderTopWidth), parseFloat(style.borderBottomWidth)];
};

Then('the first row has no divider, and the last row none below it', (world: World) => {
	expect(world.rows.length).toBe(3);
	expect(borders(world.rows[0])).toEqual([0, 0]);
	expect(borders(world.rows.at(-1)!)[1]).toBe(0);
});

Then('each row after the first has a divider above it', (world: World) => {
	for (const row of world.rows.slice(1)) expect(borders(row)[0]).toBe(1);
});

Given(
	'an Exercise row for {string}, primary Muscle {string}, with the page margins',
	async (world: World, name: string, muscle: string) => {
		await render(
			ExerciseRow,
			{ exercise: exercise(name, muscle.toLowerCase() as MuscleKey) },
			{ baseElement: pageMargins(world) }
		);
		await expect.element(more()).toBeVisible();
	}
);

Then('the name is one line, with the Muscle on the line below, in line with the name', () => {
	const { name, support } = lines();
	expect(name.height).toBeLessThan(30);
	expect(support.y).toBeGreaterThanOrEqual(name.y + name.height - 1);
	expect(Math.abs(support.x - name.x)).toBeLessThanOrEqual(1);
});

Then('⋮ is centred on the row', () => {
	expect(
		Math.abs(middleOf(boxOf(link().element())) - middleOf(boxOf(more().element())))
	).toBeLessThanOrEqual(2);
});

Then('the name wraps, with the Muscle on the line below, in line with the name', () => {
	const { name, support } = lines();
	expect(name.height).toBeGreaterThan(30);
	expect(support.y).toBeGreaterThanOrEqual(name.y + name.height - 1);
	expect(Math.abs(support.x - name.x)).toBeLessThanOrEqual(1);
});

Then('the row is at least 88 pixels tall, with ⋮ at its top', async () => {
	const row = boxOf(link().element());
	expect(row.height).toBeGreaterThanOrEqual(88);
	await expect.poll(() => boxOf(more().element()).y - row.y).toBeLessThanOrEqual(1);
	expect(middleOf(boxOf(more().element()))).toBeLessThan(middleOf(row) - 10);
});

Given('the Owner opened the ⋮ menu of the row', async () => {
	await more().click();
	await expect.element(page.getByRole('menu')).toBeVisible();
});

When('the Owner presses Tab in the menu', () => userEvent.keyboard('{Tab}'));

When('the Owner taps outside the menu', async () => {
	const outside = page.getByRole('button', { name: 'Close menu', exact: true });
	await commands.pressDown(outside.selector);
	await expect.element(outside).not.toBeInTheDocument();
	await commands.pressUp();
});

Then('⋮ has the focus', async () => {
	await expect.element(more()).toHaveFocus();
});

const rowOf = () => link().element().closest('.exrow')!;
const PAGE_MARGIN = 24;
const BG = 'rgb(14, 15, 17)';

Given(
	'an Exercise row for {string} with no Muscle line, with the page margins',
	async (world: World, name: string) => {
		world.margins?.remove();
		await render(
			ExerciseRow,
			{ exercise: exercise(name), muscle: false },
			{ baseElement: pageMargins(world) }
		);
		await expect.element(page.getByRole('link', { name })).toBeVisible();
	}
);

Then('the row spans the full width of the page, past the page margins', (world: World) => {
	const row = boxOf(rowOf());
	const pageBox = boxOf(world.margins!);
	expect(row.left).toBe(pageBox.left);
	expect(row.right).toBe(pageBox.right);
});

Then('the name starts at the page margin', (world: World) => {
	const name = boxOf(link().element().children[0]);
	expect(name.left - boxOf(world.margins!).left).toBe(PAGE_MARGIN);
});

Then('the row is filled with the page background', () => {
	const front = link().element().closest('[role="presentation"]')!;
	expect(getComputedStyle(front).backgroundColor).toBe(BG);
});

Then('the row is {int} px tall', async (_world: World, height: number) => {
	await expect.poll(() => boxOf(link().element().closest('.exrow')!).height).toBe(height);
});

const rowLink = (name: string) => page.getByRole('link', { name: new RegExp(`^${name}`) });

Given('the Owner focused the row {string}', async (world: World, name: string) => {
	await expect
		.element(page.getByRole('button', { name: `More actions for ${name}`, exact: true }))
		.toBeVisible();
	world.opened = 0;
	rowLink(name)
		.element()
		.addEventListener('click', (event) => {
			event.preventDefault();
			world.opened!++;
		});
	rowLink(name).element().focus();
	await expect.element(rowLink(name)).toHaveFocus();
});

When('the Owner presses ArrowDown twice', () => userEvent.keyboard('{ArrowDown}{ArrowDown}'));

When(/^the Owner presses (ArrowUp|ArrowRight|ArrowLeft)$/, (_world: World, key: string) =>
	userEvent.keyboard(`{${key}}`)
);

Then('the focus is on the row {string}', async (_world: World, name: string) => {
	await expect.element(rowLink(name)).toHaveFocus();
});

Then('the focus is on ⋮ of {string}', async (_world: World, name: string) => {
	await expect
		.element(page.getByRole('button', { name: `More actions for ${name}`, exact: true }))
		.toHaveFocus();
});

Then('the row {string} opened once', async (world: World, name: string) => {
	await expect.element(rowLink(name)).toHaveFocus();
	expect(world.opened).toBe(1);
});
