import { expect, test, type Page } from '@playwright/test';
import { addFromSearch, searchFor } from './search.js';

const dialog = (page: Page, name: string) => page.getByRole('dialog', { name, exact: true });
const rows = (page: Page) =>
	page.getByRole('list', { name: 'Exercises in Day 1', exact: true }).getByRole('listitem');

async function addOwnExercise(page: Page, name: string) {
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

async function createProgram(page: Page, name: string, perWeek: number) {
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

async function pickChest(page: Page, names: string[]) {
	await page.getByRole('button', { name: 'Add Exercise', exact: true }).click();
	const picker = dialog(page, 'Add to Day 1');
	const [first, ...rest] = names;
	await picker.getByRole('button', { name: /^Chest/ }).click();
	await picker.getByRole('checkbox', { name: first, exact: true }).check();
	await page.goBack();
	await expect(picker.getByRole('button', { name: /^Chest/ })).toBeVisible();
	await picker.getByRole('button', { name: /^Chest/ }).click();
	for (const name of rest) await picker.getByRole('checkbox', { name, exact: true }).check();
	await picker.getByRole('button', { name: 'Save', exact: true }).click();
	await expect(picker).toBeHidden();
}

async function savePlan(page: Page, name: string, from: number, to: number) {
	await rows(page)
		.getByRole('button', { name: new RegExp(`^[A-Z]\\d*\\s*${name}`) })
		.click();
	const sheet = dialog(page, name);
	await sheet.getByRole('textbox', { name: 'Reps from' }).fill(String(from));
	await sheet.getByRole('textbox', { name: 'Reps to' }).fill(String(to));
	await sheet.getByRole('button', { name: 'Save', exact: true }).click();
	await expect(sheet).toBeHidden();
}

test('From an empty app to a Workout Day with a Superset', async ({ page }) => {
	await addOwnExercise(page, 'Cable Fly');
	await createProgram(page, 'Push Pull Legs', 4);
	const address = page.url();
	await pickChest(page, ['Barbell Bench Press', 'Cable Fly']);
	await savePlan(page, 'Cable Fly', 12, 15);
	await page
		.getByRole('button', { name: 'Superset Barbell Bench Press with Cable Fly', exact: true })
		.click();
	await expect(rows(page)).toHaveText([/A1\s*Barbell Bench Press/, /A2\s*Cable Fly/]);

	await page.reload();
	await page.goto(address);

	await expect(page.getByRole('tab', { name: 'Day 1', exact: true })).toBeVisible();
	await expect(rows(page)).toHaveText([
		/A1\s*Barbell Bench Press\s*3 × 8–12/,
		/A2\s*Cable Fly\s*3 × 12–15/
	]);
});
