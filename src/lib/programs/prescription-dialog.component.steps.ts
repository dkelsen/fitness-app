import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { userEvent } from 'vitest/browser';
import {
	givenDayHolding,
	openProgramPage,
	rowOf,
	type ProgramScreen
} from '../testing/program-screen.js';

type World = ProgramScreen & { editing: string };

const dialog = (world: World) =>
	world.screen.getByRole('dialog', { name: world.editing, exact: true });
const field = (world: World, name: string) =>
	dialog(world).getByRole('textbox', { name: new RegExp(`(^| )${name}$`) });

Given(
	'the dialog for {string} is open, with {int} typed in {string} and {int} in {string}, and no error shown',
	async (world: World, name: string, first: number, at: string, second: number, to: string) => {
		await givenDayHolding(world, 'Push', [name]);
		await openProgramPage(world);
		await rowOf(world, name).getByRole('button', { name, exact: false }).first().click();
		world.editing = name;
		await expect.element(dialog(world)).toBeVisible();
		await field(world, at).fill(String(first));
		await userEvent.keyboard('{Enter}');
		await expect.element(field(world, to)).toHaveFocus();
		await expect.element(dialog(world)).toBeVisible();
		await field(world, to).fill(String(second));
		await userEvent.tab();
		await expect.element(dialog(world).getByRole('alert')).not.toBeInTheDocument();
	}
);

When('the Owner taps Save', async (world: World) => {
	await dialog(world).getByRole('button', { name: 'Save', exact: true }).click();
});

Then(
	'the dialog title is {string} and its subtitle is {string}',
	async (world: World, title: string, subtitle: string) => {
		world.editing = title;
		await expect.element(dialog(world)).toBeVisible();
		await expect.element(dialog(world).getByText(subtitle, { exact: true })).toBeVisible();
	}
);

Then('{string} shows {string}', async (world: World, name: string, problem: string) => {
	await expect.element(field(world, name)).toHaveAccessibleDescription(problem);
});
