import { expect, test, type Page } from '@playwright/test';
import { addOwnExercise, createProgram, dialog, pickInto } from './programs.js';

const rows = (page: Page) =>
	page.getByRole('list', { name: 'Exercises in Day 1', exact: true }).getByRole('listitem');

async function savePlan(page: Page, name: string, from: number, to: number) {
	await rows(page)
		.getByRole('button', { name: new RegExp(`^${name}`) })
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
	await pickInto(page, 'Day 1', ['Barbell Bench Press', 'Cable Fly']);
	await savePlan(page, 'Cable Fly', 12, 15);
	await page
		.getByRole('button', { name: 'Superset Barbell Bench Press with Cable Fly', exact: true })
		.click();
	await expect(
		page.getByRole('button', {
			name: 'Superset Barbell Bench Press with Cable Fly',
			exact: true,
			pressed: true
		})
	).toBeVisible();

	await page.reload();
	await page.goto(address);

	await expect(page.getByRole('tab', { name: 'Day 1', exact: true })).toBeVisible();
	await expect(rows(page)).toHaveText([
		/A1\s*Barbell Bench Press\s*3 × 8–12/,
		/A2\s*Cable Fly\s*3 × 12–15/
	]);
});
