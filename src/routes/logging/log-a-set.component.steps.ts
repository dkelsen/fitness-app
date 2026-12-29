import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import {
	givenDayPlanned,
	openLoggingPage,
	setBox,
	type TrainingScreen as World
} from '#lib/testing/training-screen.js';

Given(
	'the logging page with {string} at {int}–{int} s',
	async (world: World, exercise: string, from: number, to: number) => {
		await givenDayPlanned('Push', [{ exercise, plan: { sets: 3, from, to } }]);
		await openLoggingPage(world);
	}
);

When('the Owner taps the box of Set {int}', async (world: World, number: number) => {
	await setBox(world, number).click();
});

Then('the sheet has the fields {string} and {string}', async (world: World, ...names: string[]) => {
	const fields = world.screen.getByRole('dialog').getByRole('textbox');
	await expect.element(fields.first()).toBeVisible();
	for (const [at, name] of names.entries())
		await expect.element(fields.nth(at)).toHaveAccessibleName(name);
	expect(fields.elements()).toHaveLength(names.length);
});

Given(
	'the logging page with {string} and nothing logged',
	async (world: World, exercise: string) => {
		await givenDayPlanned('Push', [{ exercise }]);
		await openLoggingPage(world);
	}
);

When(
	'the Owner types {float} × {float} for Set {int} and taps Log',
	async (world: World, weight: number, count: number, number: number) => {
		await setBox(world, number).click();
		const dialog = world.screen.getByRole('dialog');
		await dialog.getByRole('textbox', { name: 'Weight', exact: true }).fill(String(weight));
		await dialog.getByRole('textbox', { name: 'Reps', exact: true }).fill(String(count));
		await dialog.getByRole('button', { name: 'Log', exact: true }).click();
	}
);

When('the Owner taps Log a second time', async (world: World) => {
	await world.screen.getByRole('dialog').getByRole('button', { name: 'Log', exact: true }).click();
});

Then(
	'the sheet stays open with {string} and {float} × {float}',
	async (world: World, problem: string, weight: number, count: number) => {
		const dialog = world.screen.getByRole('dialog');
		await expect.element(dialog.getByText(problem, { exact: true })).toBeVisible();
		await expect
			.element(dialog.getByRole('textbox', { name: 'Weight', exact: true }))
			.toHaveValue(String(weight));
		await expect
			.element(dialog.getByRole('textbox', { name: 'Reps', exact: true }))
			.toHaveValue(String(count));
	}
);

Then(
	'the sheet closes and the box of Set {int} shows {string}',
	async (world: World, number: number, text: string) => {
		await expect.element(world.screen.getByRole('dialog')).not.toBeInTheDocument();
		await expect.element(setBox(world, number)).toHaveTextContent(text);
	}
);
