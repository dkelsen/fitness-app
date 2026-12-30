import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { userEvent } from 'vitest/browser';
import {
	dialog,
	field,
	openPrescription,
	tapStepper,
	type DialogWorld as World
} from '../testing/prescription-dialog-screen.js';
import { givenDayHolding, openProgramPage } from '../testing/program-screen.js';

Given(
	'the Owner is prescribing {string}, with {int} as the {string} number and {int} as the {string} number, and no mistake shown yet',
	async (world: World, name: string, first: number, at: string, second: number, to: string) => {
		await givenDayHolding(world, 'Push', [name]);
		await openProgramPage(world);
		await openPrescription(world, name);
		await field(world, at).fill(String(first));
		await userEvent.keyboard('{Enter}');
		await expect.element(field(world, to)).toHaveFocus();
		await expect.element(dialog(world)).toBeVisible();
		await field(world, to).fill(String(second));
		await userEvent.tab();
		await expect.element(dialog(world).getByRole('alert')).not.toBeInTheDocument();
	}
);

Given('the Owner is prescribing {string}', async (world: World, name: string) => {
	await givenDayHolding(world, 'Push', [name]);
	await openProgramPage(world);
	await openPrescription(world, name);
});

When('the Owner taps Save', async (world: World) => {
	await dialog(world).getByRole('button', { name: 'Save', exact: true }).click();
});

When('the Owner opens the Prescription of {string}', openPrescription);

When('the Owner saves the Prescription', async (world: World) => {
	await dialog(world).getByRole('button', { name: 'Save', exact: true }).click();
});

When(
	'the Owner types {string} as the {string} number',
	async (world: World, typed: string, name: string) => {
		await field(world, name).click();
		await userEvent.keyboard(typed);
	}
);

When('the Owner moves on from that number', async () => {
	await userEvent.tab();
});

When('the Owner raises From by one step', (world: World) => tapStepper(world, 'More Reps from'));

When('the Owner lowers Sets by one step', (world: World) => tapStepper(world, 'Fewer Sets'));

Then('the {string} number is {string}', async (world: World, name: string, value: string) => {
	await expect.element(field(world, name)).toHaveValue(value);
});

Then(
	'the {string} number is refused: {string}',
	async (world: World, name: string, problem: string) => {
		await expect.element(field(world, name)).toHaveAccessibleDescription(problem);
	}
);

Then(
	'the Owner sees it is for {string}, with {string}',
	async (world: World, title: string, subtitle: string) => {
		world.editing = title;
		await expect.element(dialog(world)).toBeVisible();
		await expect.element(dialog(world).getByText(subtitle, { exact: true })).toBeVisible();
	}
);
