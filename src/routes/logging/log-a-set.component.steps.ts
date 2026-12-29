import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { placeOf } from '#lib/testing/measure.js';
import {
	givenDayPlanned,
	openLoggingPage,
	setBox,
	type TrainingScreen as World
} from '#lib/testing/training-screen.js';

type SheetScreen = World & { before: ReturnType<typeof places> };

const sheet = (world: World) => world.screen.getByRole('dialog');
const field = (world: World, name: string) =>
	sheet(world).getByRole('textbox', { name, exact: true });
const logButton = (world: World) => sheet(world).getByRole('button', { name: 'Log', exact: true });
const places = (world: World) => ({
	sheet: placeOf(sheet(world).element()),
	log: placeOf(logButton(world).element())
});

Given(
	'the logging page with {string} at {int}–{int} s',
	async (world: World, exercise: string, from: number, to: number) => {
		await givenDayPlanned('Push', [{ exercise, plan: { sets: 3, from, to } }]);
		await openLoggingPage(world);
	}
);

Given(
	'the sheet of Set {int} of {string} is open with Reps empty',
	async (world: SheetScreen, number: number, exercise: string) => {
		await givenDayPlanned('Push', [{ exercise }]);
		await openLoggingPage(world);
		await setBox(world, number).click();
		await expect.element(field(world, 'Weight')).toHaveFocus();
		await expect.element(field(world, 'Reps')).toHaveValue('');
		world.before = places(world);
	}
);

When('the Owner taps Log', async (world: World) => {
	await logButton(world).click();
});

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

Then('Reps shows {string} and has the focus', async (world: World, problem: string) => {
	await expect.element(field(world, 'Reps')).toHaveAccessibleDescription(problem);
	await expect.element(sheet(world).getByText(problem, { exact: true })).toBeVisible();
	await expect.element(field(world, 'Reps')).toHaveFocus();
});

Then('the Log button is at the same place as before', (world: SheetScreen) => {
	expect(places(world)).toEqual(world.before);
});
