import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { back } from '#lib/testing/fake-router.svelte.js';
import {
	main,
	openPrograms,
	type ProgramsWorld as World
} from '#lib/testing/programs-page-screen.js';

const dialog = (world: World) =>
	world.screen.getByRole('alertdialog', { name: 'Rename Program', exact: true });
const nameField = (world: World) => dialog(world).getByRole('textbox', { name: 'Name' });
const button = (world: World, name: string) =>
	dialog(world).getByRole('button', { name, exact: true });
const menuButton = (world: World, name: string) =>
	main(world).getByRole('button', { name: `More actions for ${name}`, exact: true });

async function startRenaming(world: World, name: string) {
	await menuButton(world, name).click();
	const item = world.screen.getByRole('menuitem', { name: 'Rename', exact: true });
	await expect.element(item).toBeVisible();
	await item.click();
	await expect.element(dialog(world)).toBeVisible();
}

Given('the Programs are open in the list', openPrograms);

When(
	/^the Owner renames "([^"]*)" from the list to "([^"]*)"$/,
	async (world: World, name: string, to: string) => {
		await startRenaming(world, name);
		await nameField(world).fill(to);
		await button(world, 'Rename').click();
	}
);

When('the Owner starts to rename {string} from the list', startRenaming);

When(
	'the Owner types {string} for {string} and cancels',
	async (world: World, to: string, name: string) => {
		await startRenaming(world, name);
		await nameField(world).fill(to);
		await button(world, 'Cancel').click();
	}
);

When(
	'the Owner types {string} for {string} and goes Back',
	async (world: World, to: string, name: string) => {
		await startRenaming(world, name);
		await nameField(world).fill(to);
		await back();
	}
);

Then('the name {string} is filled in, ready to type over', async (world: World, name: string) => {
	await expect.element(nameField(world)).toHaveValue(name);
	await expect.element(nameField(world)).toHaveFocus();
	const field = nameField(world).element() as HTMLInputElement;
	expect([field.selectionStart, field.selectionEnd]).toEqual([0, name.length]);
});

Then('the new name is refused with {string}', async (world: World, error: string) => {
	await expect.element(nameField(world)).toHaveAccessibleDescription(error);
	await expect.element(dialog(world)).toBeVisible();
});

Then('the Owner is back at the menu of {string}', async (world: World, name: string) => {
	await expect.element(dialog(world)).not.toBeInTheDocument();
	await expect.element(menuButton(world, name)).toHaveFocus();
});
