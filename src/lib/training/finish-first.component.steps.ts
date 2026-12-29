import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { page as browser } from 'vitest/browser';
import { deviceTraining } from '#lib/device-store.js';
import { back, page } from '#lib/testing/fake-router.svelte.js';
import { searchOf } from '#lib/training/cycle-day-address.js';
import {
	chooseInMenu,
	fillProgram,
	givenProgramOnDevice,
	givenPushInProgress,
	givenTrainableProgram,
	openCycleDayPage,
	openPage,
	placeOf,
	programChoice,
	setBox,
	skipUntil,
	startCycleOf,
	startForm,
	weeksField,
	type TrainingScreen as World
} from '#lib/testing/training-screen.js';

const DAYS = ['Push', 'Pull', 'Legs'];

const main = (world: World) => world.screen.getByRole('main');

const openDay = (world: World, name: string) => openCycleDayPage(world, 1, DAYS.indexOf(name) + 1);

const ofProgram = (name: string) => `More actions for ${name}`;

Given('the Lifting Session "Push" in progress in a Cycle of "Push Pull Legs"', givenPushInProgress);

When('the Owner taps {string} for {string}', async (world: World, item: string, name: string) => {
	await openPage(world, '/programs');
	await chooseInMenu(world, ofProgram(name), item);
});

When(
	'the Owner taps Start on the Cycle Day page of {string}',
	async (world: World, name: string) => {
		await openDay(world, name);
		await main(world).getByRole('link', { name: 'Start', exact: true }).click();
	}
);

When(
	'the Owner taps {string} on the done {string}',
	async (world: World, item: string, name: string) => {
		await openDay(world, name);
		await chooseInMenu(world, 'More actions', item);
	}
);

When('the Owner archives {string} on the Programs page', async (world: World, name: string) => {
	await openPage(world, '/programs');
	await chooseInMenu(world, ofProgram(name), 'Archive');
});

Then(
	'{string} opens the logging page of {string}',
	async (world: World, label: string, name: string) => {
		await browser.getByRole('button', { name: label, exact: true }).click();
		await expect
			.element(main(world).getByRole('heading', { level: 1, name, exact: true }))
			.toBeVisible();
		expect(page.url.pathname).toBe('/logging');
	}
);

Given(
	'a running Cycle of {string} with Cycle Day {int}, {string}, skipped and Cycle Day {int}, {string}, next',
	async (
		_world: World,
		program: string,
		skipped: number,
		skippedName: string,
		next: number,
		nextName: string
	) => {
		await givenTrainableProgram('Upper Lower');
		await startCycleOf(await givenTrainableProgram(program));
		await skipUntil(1, next);
		if (DAYS[skipped - 1] !== skippedName || DAYS[next - 1] !== nextName)
			throw new Error(`${program} has other Workout Days on these Cycle Days`);
	}
);

const setSheet = (number: string, exercise: string) =>
	browser.getByRole('dialog', { name: `${exercise}, Set ${number}`, exact: true });

const setField = (number: string, exercise: string, name: string) =>
	setSheet(number, exercise).getByRole('textbox', { name, exact: true });

const tapButton = {
	Log: () => browser.getByRole('button', { name: 'Log', exact: true }).click(),
	Start: () => startForm().getByRole('button', { name: 'Start', exact: true }).click()
};

Given(
	/^the sheet of Set (\d+) of "([^"]*)" in "([^"]*)" is open with ([\d.]+) × ([\d.]+)$/,
	async (world: World, number: string, exercise: string, day: string, ...typed: string[]) => {
		const place = await placeOf(1, DAYS.indexOf(day) + 1);
		await openPage(world, `/logging?${searchOf(place)}`);
		await setBox(world, Number(number)).click();
		await setField(number, exercise, 'Weight').fill(typed[0]);
		await setField(number, exercise, 'Reps').fill(typed[1]);
	}
);

Given(
	'the form "Start a Cycle" is open with {string} picked and {int} Cycle Weeks',
	async (world: World, name: string, weeks: number) => {
		await fillProgram(await givenProgramOnDevice('Full Body', ['Day 1']));
		await openPage(world, '/programs');
		await chooseInMenu(world, ofProgram('Full Body'), 'Start a Cycle');
		await browser.getByRole('button', { name: 'Continue', exact: true }).click();
		await programChoice(name).click();
		await expect.element(programChoice(name)).toBeChecked();
		await weeksField().fill(String(weeks));
	}
);

Given(
	'another Device started a redo of {string} in the meantime',
	async (_world: World, name: string) => {
		const training = await deviceTraining();
		const place = await placeOf(1, DAYS.indexOf(name) + 1);
		const redoOf = (await training.cycleDay(place).read())?.redoOf;
		const redo = { ...place, redoOf };
		const page = await training.logging(redo).read();
		if (!page) throw new Error(`${name} offers no redo`);
		const [box] = page.exercises[0].boxes;
		const logged = await training.log(redo, { ...box.place, weight: '20', count: '12' });
		if (!logged.ok) throw new Error(`could not start the redo of ${name}: ${logged.problem}`);
	}
);

When('the Owner taps Start', tapButton.Start);

When(
	/^the Owner taps (Log|Start) again, and then "([^"]*)"$/,
	async (_world: World, button: keyof typeof tapButton, label: string) => {
		await tapButton[button]();
		await browser.getByRole('button', { name: label, exact: true }).click();
	}
);

Then(
	/^the sheet of Set (\d+) of "([^"]*)" in "([^"]*)" still has ([\d.]+) × ([\d.]+)$/,
	async (world: World, number: string, exercise: string, day: string, ...typed: string[]) => {
		await expect.element(setField(number, exercise, 'Weight')).toHaveValue(typed[0]);
		await expect.element(setField(number, exercise, 'Reps')).toHaveValue(typed[1]);
		const title = world.screen.getByRole('heading', { level: 1, name: day, includeHidden: true });
		await expect.element(title).toBeInTheDocument();
	}
);

Then(
	'the form "Start a Cycle" still has {string} picked and {int} Cycle Weeks',
	async (_world: World, name: string, weeks: number) => {
		await expect.element(programChoice(name)).toBeChecked();
		await expect.element(weeksField()).toHaveValue(String(weeks));
	}
);

Then('after Back, Home shows with nothing open over it', async (world: World) => {
	await back();
	await expect
		.element(main(world).getByRole('heading', { level: 1, name: 'Home', exact: true }))
		.toBeVisible();
	expect(page.url.pathname).toBe('/');
	for (const role of ['dialog', 'alertdialog', 'menu'] as const)
		await expect.element(browser.getByRole(role)).not.toBeInTheDocument();
});
