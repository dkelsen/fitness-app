import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import {
	expectProblemAtReps,
	expectSetLogged,
	field,
	logButton,
	logInSheet,
	openSetWithNoReps,
	openWithLastTime,
	openWithSetLogged,
	sheet,
	typeOverSet
} from '#lib/testing/logging-screen.js';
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

Given(
	'the Owner is about to log Set {int} of {string} with no reps',
	async (world: World, number: number, exercise: string) => {
		await openSetWithNoReps(world, number, exercise);
	}
);

Given(
	'Set 1 of {string} is logged at {float} × {float}',
	async (world: World, exercise: string, weight: number, count: number) => {
		await openWithSetLogged(world, exercise, `${weight} × ${count}`);
	}
);

Given(
	'the logging page with last time {float} × {float} for Set {int} of {string}',
	async (world: World, weight: number, count: number, number: number, exercise: string) => {
		if (number !== 1) throw new Error('last time has Set 1 only');
		await openWithLastTime(world, exercise, `${weight} × ${count}`);
	}
);

When('the Owner clears Set {int}', async (world: World, number: number) => {
	await setBox(world, number).click();
	await sheet(world).getByRole('button', { name: 'Clear', exact: true }).click();
});

When(
	'the Owner logs Set {int} with {string} reps, keeping the weight of last time',
	async (world: World, number: number, count: string) => {
		await logInSheet(world, number, 'Reps', count);
	}
);

When(
	'the Owner types {string} reps and {string} weight over the numbers of Set {int}',
	async (world: World, count: string, weight: string, number: number) => {
		await typeOverSet(world, number, count, weight);
	}
);

Then(
	'Set {int} now reads as logged at {string}',
	async (world: World, number: number, text: string) => {
		await expectSetLogged(world, number, text);
	}
);

When('the Owner tries to log the Set', async (world: World) => {
	await logButton(world).click();
});

When('the Owner goes to log Set {int}', async (world: World, number: number) => {
	await setBox(world, number).click();
});

Then(
	'logging that Set asks for {string} and {string}',
	async (world: World, ...names: string[]) => {
		const fields = world.screen.getByRole('dialog').getByRole('textbox');
		await expect.element(fields.first()).toBeVisible();
		for (const [at, name] of names.entries())
			await expect.element(fields.nth(at)).toHaveAccessibleName(name);
		expect(fields.elements()).toHaveLength(names.length);
	}
);

Given(
	'the logging page with {string} and nothing logged',
	async (world: World, exercise: string) => {
		await givenDayPlanned('Push', [{ exercise }]);
		await openLoggingPage(world);
	}
);

When(
	'the Owner tries to log {float} × {float} for Set {int}',
	async (world: World, weight: number, count: number, number: number) => {
		await setBox(world, number).click();
		await field(world, 'Weight').fill(String(weight));
		await field(world, 'Reps').fill(String(count));
		await logButton(world).click();
	}
);

When('the Owner tries to log that Set again', async (world: World) => {
	await logButton(world).click();
});

Then(
	'the app says {string} and keeps {float} × {float} to try again',
	async (world: World, problem: string, weight: number, count: number) => {
		await expect.element(sheet(world).getByText(problem, { exact: true })).toBeVisible();
		await expect.element(field(world, 'Weight')).toHaveValue(String(weight));
		await expect.element(field(world, 'Reps')).toHaveValue(String(count));
	}
);

Then(
	'Set 1 is no longer logged, and the app says {string} and offers Undo',
	async (world: World, text: string) => {
		await expect.element(setBox(world, 1)).toHaveAccessibleName('Set 1, not logged');
		const snackbar = world.screen.getByRole('status');
		await expect.element(snackbar.getByText(text, { exact: true }).first()).toBeInTheDocument();
		await expect.element(snackbar.getByRole('button', { name: 'Undo', exact: true })).toBeVisible();
	}
);

Then('the app says {string} and is ready for the reps', async (world: World, problem: string) => {
	await expectProblemAtReps(world, problem);
});
