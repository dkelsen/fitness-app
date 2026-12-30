import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { page as browser } from 'vitest/browser';
import { devicePrograms, deviceTraining } from '#lib/device-store.js';
import type { Prescription } from '#lib/programs/programs.js';
import { holdHistory } from '#lib/testing/fake-router.svelte.js';
import {
	givenDayPlanned,
	logSets,
	openLoggingPage,
	placeOf,
	type TrainingScreen
} from '#lib/testing/training-screen.js';

interface World extends TrainingScreen {
	swapping: string;
	picked: string;
	editing: string;
	planned: Prescription[];
}

const choice = (name: string) =>
	browser.getByRole('alertdialog', { name: `Swap to ${name}?`, exact: true });

const form = (name: string) => browser.getByRole('dialog', { name, exact: true });

async function openPicker({ screen }: World, exercise: string) {
	await screen.getByRole('button', { name: `More actions for ${exercise}`, exact: true }).click();
	await screen.getByRole('menuitem', { name: 'Swap Exercise', exact: true }).click();
}

async function pick(world: World, exercise: string) {
	await openPicker(world, world.swapping);
	const picker = world.screen.getByRole('dialog', { name: /^Swap / });
	await picker.getByRole('searchbox').fill(exercise);
	await picker.getByRole('radio', { name: exercise, exact: true }).click();
	await picker.getByRole('button', { name: 'Swap', exact: true }).click();
	world.picked = exercise;
	world.editing = exercise;
}

async function chooses({ picked }: World, option: string, button: string) {
	await choice(picked).getByRole('radio', { name: option, exact: true }).click();
	await choice(picked).getByRole('button', { name: button, exact: true }).click();
}

const taps = ({ picked }: World, button: string) =>
	choice(picked).or(form(picked)).getByRole('button', { name: button, exact: true }).click();

async function expectNumbers(name: string, numbers: readonly number[]) {
	for (const [at, label] of ['Sets', 'Reps from', 'Reps to'].entries())
		await expect
			.element(form(name).getByRole('textbox', { name: label }))
			.toHaveValue(String(numbers[at]));
}

async function expectSwapped({ screen }: World, exercise: string, text: string) {
	await expect
		.element(screen.getByRole('main').getByRole('heading').filter({ hasText: exercise }))
		.toBeVisible();
	const snackbar = browser.getByRole('status').filter({ hasText: text });
	await expect.element(snackbar.getByText(text, { exact: true }).first()).toBeVisible();
	await expect.element(snackbar.getByRole('button', { name: 'Undo' })).toBeVisible();
}

async function expectPlanned(world: World, exercise: string, sets: number) {
	const programs = await devicePrograms();
	const [{ workoutDayId }] = world.planned;
	await expect
		.poll(async () => (await programs.prescriptions(workoutDayId)).map(planOf))
		.toEqual([[exercise, sets]]);
}

async function expectBothPlanned(world: World, exercise: string, sets: number) {
	const training = await deviceTraining();
	await expectPlanned(world, exercise, sets);
	const page = await training.logging(await placeOf(1, 1)).read();
	expect(page?.exercises.map(({ exercise, boxes }) => [exercise, boxes.length])).toEqual([
		[exercise, sets]
	]);
	const main = world.screen.getByRole('main');
	await expect.element(main.getByRole('heading').filter({ hasText: exercise })).toBeVisible();
	await expect
		.poll(() => main.getByRole('button', { name: /^Set \d+\b/ }).elements().length)
		.toBe(sets);
}

const planOf = ({ exercise, sets }: Prescription) => [exercise, sets];

Given('the logging page with {string}', async (world: World, exercise: string) => {
	world.planned = await givenDayPlanned('Push', [{ exercise }]);
	await openLoggingPage(world);
	world.swapping = exercise;
});

Given(
	/^the Owner swaps "([^"]*)" at (\d+) × (\d+)–(\d+) to "([^"]*)"$/,
	async (world: World, exercise: string, ...cells: string[]) => {
		const [sets, from, to] = cells.slice(0, 3).map(Number);
		await givenDayPlanned('Push', [{ exercise, plan: { sets, from, to } }]);
		await openLoggingPage(world);
		world.swapping = exercise;
		await pick(world, cells[3]);
	}
);

Given(
	"today's plan holds {string} and {string}",
	async (world: World, first: string, second: string) => {
		await givenDayPlanned('Push', [{ exercise: first }, { exercise: second }]);
		await openLoggingPage(world);
	}
);

Given(
	/^the form "([^"]*)" is open, to swap "([^"]*)" at (\d+) × (\d+)–(\d+) to "([^"]*)"$/,
	async (world: World, subtitle: string, exercise: string, ...cells: string[]) => {
		const [sets, from, to] = cells.slice(0, 3).map(Number);
		world.planned = await givenDayPlanned('Push', [{ exercise, plan: { sets, from, to } }]);
		await openLoggingPage(world);
		world.swapping = exercise;
		await pick(world, cells[3]);
		await chooses(world, 'Update the Workout Day', 'Swap');
		await expect.element(form(world.picked).getByText(subtitle, { exact: true })).toBeVisible();
	}
);

Given(
	'a Lifting Session {string} in progress, with the form {string} open to swap {string} to {string}',
	async (world: World, day: string, subtitle: string, from: string, to: string) => {
		world.planned = await givenDayPlanned(day, [{ exercise: from }, { exercise: 'Cable Fly' }]);
		await logSets(world.planned[1], ['20 × 12']);
		await openLoggingPage(world);
		world.swapping = from;
		await pick(world, to);
		await chooses(world, 'Update the Workout Day', 'Swap');
		await expect.element(form(to).getByText(subtitle, { exact: true })).toBeVisible();
	}
);

Given(
	'another Device removed {string} from {string} in the meantime',
	async (world: World, exercise: string, day: string) => {
		const held = world.planned.find((one) => one.exercise === exercise);
		if (!held) throw new Error(`${day} does not hold ${exercise}`);
		const removed = await (await devicePrograms()).removePrescription(held.id);
		if (!removed.ok) throw new Error(`could not remove ${exercise}: ${removed.problem}`);
	}
);

When('the Owner opens the Swap picker for {string}', async (world: World, exercise: string) => {
	await openPicker(world, exercise);
});

When('the Owner swaps it to {string}', async (world: World, exercise: string) => {
	await pick(world, exercise);
});

When(
	'the Owner swaps it to {string} for this Lifting Session only',
	async (world: World, exercise: string) => {
		await pick(world, exercise);
		await chooses(world, 'This Lifting Session only', 'Swap');
		await taps(world, 'Save');
	}
);

When(
	'the Owner chooses {string} and taps {string}',
	async (world: World, option: string, button: string) => {
		await chooses(world, option, button);
	}
);

When('the Owner enters {int} Sets and double-taps Save', async (world: World, sets: number) => {
	await form(world.picked).getByRole('textbox', { name: 'Sets' }).fill(String(sets));
	const save = form(world.picked).getByRole('button', { name: 'Save', exact: true }).element();
	const tap = () =>
		save.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
	const letFirstSaveEnd = holdHistory();
	tap();
	await expectPlanned(world, world.picked, sets);
	tap();
	letFirstSaveEnd();
});

Then(
	'the dialog has {string} selected, above {string}',
	async (world: World, selected: string, below: string) => {
		const first = choice(world.picked).getByRole('radio', { name: selected, exact: true });
		const second = choice(world.picked).getByRole('radio', { name: below, exact: true });
		await expect.element(first).toBeChecked();
		await expect.element(second).not.toBeChecked();
		expect(first.element().getBoundingClientRect().bottom).toBeLessThanOrEqual(
			second.element().getBoundingClientRect().top
		);
	}
);

Then(
	'{string} opens a form with {string}, {string} and the Sets and range of {string}',
	async (world: World, button: string, title: string, subtitle: string, old: string) => {
		await taps(world, button);
		await expect.element(form(title).getByText(subtitle, { exact: true })).toBeVisible();
		const { exercise, sets, from, to } = world.planned[0];
		expect(exercise).toBe(old);
		await expectNumbers(title, [sets, from, to]);
	}
);

Then(
	'{string} shows {string} with the snackbar {string} and Undo',
	async (world: World, button: string, exercise: string, text: string) => {
		await taps(world, button);
		await expectSwapped(world, exercise, text);
	}
);

Then(
	'{string}, then {string}, shows {string} with the snackbar {string} and Undo',
	async (world: World, first: string, second: string, exercise: string, text: string) => {
		await taps(world, first);
		await taps(world, second);
		await expectSwapped(world, exercise, text);
	}
);

Then(
	'the snackbar shows {string} with Undo, and no dialog is open',
	async (world: World, text: string) => {
		await expectSwapped(world, world.picked, text);
		await expect
			.element(browser.getByRole('dialog').or(browser.getByRole('alertdialog')))
			.not.toBeInTheDocument();
	}
);

Then(
	'the logging page shows {string} and not {string}',
	async (world: World, shown: string, gone: string) => {
		const titles = world.screen.getByRole('main').getByRole('heading');
		await expect.element(titles.filter({ hasText: shown })).toBeVisible();
		await expect.element(titles.filter({ hasText: gone })).not.toBeInTheDocument();
	}
);

Then(
	'the logging page and {string} in the Program both show {string} with {int} Sets',
	async (world: World, _day: string, exercise: string, sets: number) => {
		await expectBothPlanned(world, exercise, sets);
	}
);

Then(
	'the dialog offers {string} and not {string}',
	async (world: World, offered: string, gone: string) => {
		const options = choice(world.picked).getByRole('radio');
		await expect.element(options).toHaveAccessibleName(offered);
		await expect
			.element(choice(world.picked).getByRole('radio', { name: gone }))
			.not.toBeInTheDocument();
	}
);

Then(
	/^a form opens with "([^"]*)", "([^"]*)", (\d+) Sets and (\d+) to (\d+) reps$/,
	async (_world: World, title: string, subtitle: string, ...numbers: string[]) => {
		await expect.element(form(title).getByText(subtitle, { exact: true })).toBeVisible();
		await expectNumbers(title, numbers.map(Number));
	}
);

Then('{string} is disabled', async (world: World, exercise: string) => {
	const picker = world.screen.getByRole('dialog', { name: /^Swap / });
	await picker.getByRole('searchbox').fill(exercise);
	await expect.element(picker.getByRole('radio', { name: exercise, exact: true })).toBeDisabled();
});
