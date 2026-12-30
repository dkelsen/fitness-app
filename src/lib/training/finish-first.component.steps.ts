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

async function chooseForProgram(world: World, program: string, item: string) {
	await openPage(world, '/programs');
	await chooseInMenu(world, ofProgram(program), item);
}

When('the Owner tries to end the Cycle of {string}', async (world: World, name: string) => {
	await chooseForProgram(world, name, 'End Cycle');
});

When('the Owner tries to start a new Cycle of {string}', async (world: World, name: string) => {
	await chooseForProgram(world, name, 'Start a Cycle');
});

When('the Owner tries to start the Cycle Day {string}', async (world: World, name: string) => {
	await openDay(world, name);
	await main(world).getByRole('link', { name: 'Start', exact: true }).click();
});

When('the Owner tries to redo the done Cycle Day {string}', async (world: World, name: string) => {
	await openDay(world, name);
	await chooseInMenu(world, 'More actions', 'Redo this Cycle Day');
});

When('the Owner tries to archive the Program {string}', async (world: World, name: string) => {
	await chooseForProgram(world, name, 'Archive');
});

const finishFirst = () =>
	browser.getByRole('alertdialog', { name: 'Finish your Lifting Session first', exact: true });

Then(
	'the app asks the Owner to finish the Lifting Session first: {string}',
	async (_world: World, text: string) => {
		await expect.element(finishFirst()).toBeVisible();
		await expect.element(finishFirst()).toHaveAccessibleDescription(text);
	}
);

When('the Owner cancels', async () => {
	await finishFirst().getByRole('button', { name: 'Cancel', exact: true }).click();
});

async function goToLiftingSession(name: string) {
	await browser.getByRole('button', { name: `Go to ${name}`, exact: true }).click();
}

Then(
	'the Owner can go straight to the Lifting Session {string}',
	async (world: World, name: string) => {
		await goToLiftingSession(name);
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

const tryTo = {
	'log the Set': () => browser.getByRole('button', { name: 'Log', exact: true }).click(),
	'start the Cycle': () => startForm().getByRole('button', { name: 'Start', exact: true }).click()
};

Given(
	/^the Owner has entered ([\d.]+) × ([\d.]+) for Set (\d+) of "([^"]*)" in "([^"]*)"$/,
	async (world: World, weight: string, reps: string, ...rest: string[]) => {
		const [number, exercise, day] = rest;
		const place = await placeOf(1, DAYS.indexOf(day) + 1);
		await openPage(world, `/logging?${searchOf(place)}`);
		await setBox(world, Number(number)).click();
		await setField(number, exercise, 'Weight').fill(weight);
		await setField(number, exercise, 'Reps').fill(reps);
	}
);

Given(
	'the Owner has picked {string} and {int} Cycle Weeks for a new Cycle',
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

When('the Owner tries to log the Set', tryTo['log the Set']);

When('the Owner tries to start the Cycle', tryTo['start the Cycle']);

When(
	/^the Owner tries to (log the Set|start the Cycle) again, and then goes to the Lifting Session "([^"]*)"$/,
	async (_world: World, action: keyof typeof tryTo, name: string) => {
		await tryTo[action]();
		await goToLiftingSession(name);
	}
);

Then(
	/^([\d.]+) × ([\d.]+) is still entered for Set (\d+) of "([^"]*)" in "([^"]*)"$/,
	async (world: World, weight: string, reps: string, ...rest: string[]) => {
		const [number, exercise, day] = rest;
		await expect.element(setField(number, exercise, 'Weight')).toHaveValue(weight);
		await expect.element(setField(number, exercise, 'Reps')).toHaveValue(reps);
		const title = world.screen.getByRole('heading', { level: 1, name: day, includeHidden: true });
		await expect.element(title).toBeInTheDocument();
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
