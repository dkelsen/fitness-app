import { expect, type Page } from '@playwright/test';
import { addFromSearch, searchFor } from './search.js';

export const dialog = (page: Page, name: string) => page.getByRole('dialog', { name, exact: true });

export async function addOwnExercise(page: Page, name: string) {
	await page.goto('/exercises');
	await expect(page.getByText(/^\d+ Exercises?$/)).toBeVisible();
	await searchFor(page, name);
	await addFromSearch(page, name).click();
	const sheet = dialog(page, 'Add Exercise');
	await sheet.getByRole('button', { name: /^Primary Muscle/ }).click();
	const muscles = page.getByRole('dialog', { name: /Muscles?$/ });
	await muscles.getByRole('radio', { name: 'Chest', exact: true }).click();
	await muscles.getByRole('button', { name: 'Done', exact: true }).click();
	await sheet.getByRole('button', { name: 'Save' }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
}

export async function createProgram(page: Page, name: string, perWeek: number) {
	await page.goto('/programs');
	await expect(page.getByText('No Programs yet')).toBeVisible();
	await page.getByRole('button', { name: 'New Program', exact: true }).click();
	const sheet = dialog(page, 'New Program');
	await sheet.getByRole('textbox', { name: 'Name' }).fill(name);
	await sheet.getByRole('textbox', { name: 'Workout Days per week' }).fill(String(perWeek));
	await sheet.getByRole('button', { name: 'Save', exact: true }).click();
	await expect(page).toHaveURL(/\/programs\/[0-9a-f-]{36}$/);
	await expect(page.getByRole('tab', { name: 'Day 1', exact: true })).toBeVisible();
}

export async function pickInto(page: Page, day: string, names: string[]) {
	await page.getByRole('button', { name: 'Add Exercise', exact: true }).click();
	const picker = dialog(page, `Add to ${day}`);
	await picker.getByRole('button', { name: /^Chest/ }).click();
	for (const name of names) await picker.getByRole('checkbox', { name, exact: true }).check();
	await picker.getByRole('button', { name: 'Save', exact: true }).click();
	await expect(picker).toBeHidden();
}
