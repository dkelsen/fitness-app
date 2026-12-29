import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { page as browser } from 'vitest/browser';
import {
	givenDayPlanned,
	openLoggingPage,
	type TrainingScreen
} from '#lib/testing/training-screen.js';

interface World extends TrainingScreen {
	swapping: string;
	picked: string;
}

const choice = (name: string) =>
	browser.getByRole('alertdialog', { name: `Swap to ${name}?`, exact: true });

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
}

Given('the logging page with {string}', async (world: World, exercise: string) => {
	await givenDayPlanned('Push', [{ exercise }]);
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

When('the Owner opens the Swap picker for {string}', async (world: World, exercise: string) => {
	await openPicker(world, exercise);
});

When('the Owner swaps it to {string}', async (world: World, exercise: string) => {
	await pick(world, exercise);
});

When(
	'the Owner chooses {string} and taps {string}',
	async (world: World, option: string, button: string) => {
		const dialog = choice(world.picked);
		await dialog.getByRole('radio', { name: option, exact: true }).click();
		await dialog.getByRole('button', { name: button, exact: true }).click();
	}
);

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
	'{string} shows {string} with the snackbar {string} and Undo',
	async (world: World, button: string, exercise: string, text: string) => {
		await choice(world.picked).getByRole('button', { name: button, exact: true }).click();
		await expect
			.element(world.screen.getByRole('main').getByRole('heading').filter({ hasText: exercise }))
			.toBeVisible();
		const snackbar = browser.getByRole('status').filter({ hasText: text });
		await expect.element(snackbar.getByText(text, { exact: true }).first()).toBeVisible();
		await expect.element(snackbar.getByRole('button', { name: 'Undo' })).toBeVisible();
	}
);

Then(
	/^a form opens with "([^"]*)", "([^"]*)", (\d+) Sets and (\d+) to (\d+) reps$/,
	async (world: World, title: string, subtitle: string, ...numbers: string[]) => {
		const form = world.screen.getByRole('dialog', { name: title, exact: true });
		await expect.element(form.getByText(subtitle, { exact: true })).toBeVisible();
		for (const [at, name] of ['Sets', 'Reps from', 'Reps to'].entries())
			await expect.element(form.getByRole('textbox', { name })).toHaveValue(String(numbers[at]));
	}
);

Then('{string} is disabled', async (world: World, exercise: string) => {
	const picker = world.screen.getByRole('dialog', { name: /^Swap / });
	await picker.getByRole('searchbox').fill(exercise);
	await expect.element(picker.getByRole('radio', { name: exercise, exact: true })).toBeDisabled();
});
