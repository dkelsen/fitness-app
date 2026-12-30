import { After, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import {
	link,
	more,
	renderList,
	renderRow,
	type RowLayoutWorld
} from '#lib/testing/row-layout-screen.js';

interface World extends RowLayoutWorld {
	opened?: number;
}

After(async (world: World) => {
	await Promise.resolve(world.margins?.remove());
});

Given(
	'a lettered list of {string}, {string} and {string}',
	async (world: World, ...names: string[]) => {
		await renderList(world, names);
	}
);

Given(
	'an Exercise row for {string}, primary Muscle {string}',
	async (world: World, name: string, muscle: string) => {
		await renderRow(world, name, muscle);
	}
);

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
