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
