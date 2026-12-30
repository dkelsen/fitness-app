import { expect } from 'vitest';
import { page as browser } from 'vitest/browser';
import type { Prescription } from '#lib/programs/programs.js';
import { givenDayPlanned, openLoggingPage, type TrainingScreen } from './training-screen.js';

export interface SwapWorld extends TrainingScreen {
	swapping: string;
	picked: string;
	editing: string;
	planned: Prescription[];
}

export const choice = (name: string) =>
	browser.getByRole('alertdialog', { name: `Swap to ${name}?`, exact: true });

export const form = (name: string) => browser.getByRole('dialog', { name, exact: true });

export async function openLoggingWith(world: SwapWorld, exercise: string) {
	world.planned = await givenDayPlanned('Push', [{ exercise }]);
	await openLoggingPage(world);
	world.swapping = exercise;
}

export async function openPicker({ screen }: SwapWorld, exercise: string) {
	await screen.getByRole('button', { name: `More actions for ${exercise}`, exact: true }).click();
	await screen.getByRole('menuitem', { name: 'Swap Exercise', exact: true }).click();
}

export async function pick(world: SwapWorld, exercise: string) {
	await openPicker(world, world.swapping);
	const picker = world.screen.getByRole('dialog', { name: /^Swap / });
	await picker.getByRole('searchbox').fill(exercise);
	await picker.getByRole('radio', { name: exercise, exact: true }).click();
	await picker.getByRole('button', { name: 'Swap', exact: true }).click();
	world.picked = exercise;
	world.editing = exercise;
}

export const taps = ({ picked }: SwapWorld, button: string) =>
	choice(picked).or(form(picked)).getByRole('button', { name: button, exact: true }).click();

export async function expectChosen({ picked }: SwapWorld, selected: string, other: string) {
	const first = choice(picked).getByRole('radio', { name: selected, exact: true });
	const second = choice(picked).getByRole('radio', { name: other, exact: true });
	await expect.element(first).toBeChecked();
	await expect.element(second).not.toBeChecked();
	return [first, second] as const;
}

export async function expectNumbers(name: string, numbers: readonly number[]) {
	for (const [at, label] of ['Sets', 'Reps from', 'Reps to'].entries())
		await expect
			.element(form(name).getByRole('textbox', { name: label }))
			.toHaveValue(String(numbers[at]));
}

export async function expectFormWithPlanOf(
	world: SwapWorld,
	title: string,
	subtitle: string,
	old: string
) {
	await expect.element(form(title).getByText(subtitle, { exact: true })).toBeVisible();
	const { exercise, sets, from, to } = world.planned[0];
	expect(exercise).toBe(old);
	await expectNumbers(title, [sets, from, to]);
}

export async function expectSwapped({ screen }: SwapWorld, exercise: string, text: string) {
	await expect
		.element(screen.getByRole('main').getByRole('heading').filter({ hasText: exercise }))
		.toBeVisible();
	const snackbar = browser.getByRole('status').filter({ hasText: text });
	await expect.element(snackbar.getByText(text, { exact: true }).first()).toBeVisible();
	await expect.element(snackbar.getByRole('button', { name: 'Undo' })).toBeVisible();
}
