import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { userEvent } from 'vitest/browser';
import { colorOf, colourOfToken, placeOf } from '#lib/testing/measure.js';
import {
	givenDayPlanned,
	givenLastTime,
	logSets,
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

Given(
	'Set 1 of {string} is logged at {float} × {float}',
	async (world: World, exercise: string, weight: number, count: number) => {
		const [planned] = await givenDayPlanned('Push', [{ exercise }]);
		await logSets(planned, [`${weight} × ${count}`]);
		await openLoggingPage(world);
	}
);

Given(
	'the logging page with last time {float} × {float} for Set {int} of {string}',
	async (world: World, weight: number, count: number, number: number, exercise: string) => {
		if (number !== 1) throw new Error('last time has Set 1 only');
		const [planned] = await givenDayPlanned('Push', [{ exercise }]);
		await givenLastTime(planned, [`${weight} × ${count}`]);
		await openLoggingPage(world);
	}
);

When('the Owner opens Set {int} and taps Clear', async (world: World, number: number) => {
	await setBox(world, number).click();
	await sheet(world).getByRole('button', { name: 'Clear', exact: true }).click();
});

When(
	'the Owner taps the box of Set {int}, types {string} in {word} and taps Log',
	async (world: World, number: number, text: string, name: string) => {
		await setBox(world, number).click();
		await field(world, name).fill(text);
		await logButton(world).click();
	}
);

When(
	'the Owner opens Set {int}, types {string} at once, taps Weight, types {string} and taps Log',
	async (world: World, number: number, count: string, weight: string) => {
		await setBox(world, number).click();
		await expect.element(field(world, 'Reps')).toHaveFocus();
		await userEvent.keyboard(count);
		await field(world, 'Weight').click();
		await userEvent.keyboard(weight);
		await logButton(world).click();
	}
);

Then(
	'the sheet closes and the box shows {string} as logged',
	async (world: World, text: string) => {
		await expect.element(sheet(world)).not.toBeInTheDocument();
		const box = setBox(world, 1);
		await expect.element(box).toHaveAccessibleName(`Set 1, ${text}`);
		await expect.element(box).toHaveTextContent(text);
		await expect.poll(() => colorOf(box.element())).toBe(colourOfToken('--ink'));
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
		await field(world, 'Weight').fill(String(weight));
		await field(world, 'Reps').fill(String(count));
		await logButton(world).click();
	}
);

When('the Owner taps Log a second time', async (world: World) => {
	await logButton(world).click();
});

Then(
	'the sheet stays open with {string} and {float} × {float}',
	async (world: World, problem: string, weight: number, count: number) => {
		await expect.element(sheet(world).getByText(problem, { exact: true })).toBeVisible();
		await expect.element(field(world, 'Weight')).toHaveValue(String(weight));
		await expect.element(field(world, 'Reps')).toHaveValue(String(count));
	}
);

Then(
	'the box is no longer logged, and the snackbar shows {string} with Undo',
	async (world: World, text: string) => {
		await expect.element(setBox(world, 1)).toHaveAccessibleName('Set 1, not logged');
		const snackbar = world.screen.getByRole('status');
		await expect.element(snackbar.getByText(text, { exact: true }).first()).toBeInTheDocument();
		await expect.element(snackbar.getByRole('button', { name: 'Undo', exact: true })).toBeVisible();
	}
);

Then(
	'the sheet closes and the box of Set {int} shows {string}',
	async (world: World, number: number, text: string) => {
		await expect.element(world.screen.getByRole('dialog')).not.toBeInTheDocument();
		await expect.element(setBox(world, number)).toHaveTextContent(text);
	}
);

Then('Reps shows {string} and has the focus', async (world: World, problem: string) => {
	await expect.element(field(world, 'Reps')).toHaveAccessibleDescription(problem);
	await expect.element(sheet(world).getByText(problem, { exact: true })).toBeVisible();
	await expect.element(field(world, 'Reps')).toHaveFocus();
});

Then('the Log button is at the same place as before', (world: SheetScreen) => {
	expect(places(world)).toEqual(world.before);
});
