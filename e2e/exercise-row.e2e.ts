import { expect, test, type Locator, type Page } from '@playwright/test';
import { addExercise } from './exercises.js';

const snackbar = (page: Page) => page.getByRole('status');
const link = (page: Page, name: string) => page.getByRole('link', { name: new RegExp(`^${name}`) });
const row = (page: Page, name: string) => page.locator('.exrow', { has: link(page, name) });

async function addAndList(page: Page, name: string) {
	await addExercise(page, name, 'Quads');
	await page.goto('/exercises/added');
	await expect(link(page, name)).toBeVisible();
	await expect(row(page, name).getByRole('button', { name: /^More actions/ })).toBeVisible();
}

async function drag(page: Page, target: Locator, dx: number, dy = 0) {
	const box = (await target.boundingBox())!;
	const x = box.x + box.width - 100;
	const y = box.y + box.height / 2;
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x + dx, y + dy, { steps: 16 });
	await page.mouse.up();
}

const unique = (name: string) => `${name} ${crypto.randomUUID().slice(0, 6)}`;

test('a full swipe deletes the row at once; Undo brings it back', async ({ page }) => {
	const name = unique('Swipe Squat');
	await addAndList(page, name);
	const width = (await row(page, name).boundingBox())!.width;

	await drag(page, row(page, name), -Math.ceil(width * 0.7));

	await expect(snackbar(page)).toContainText(`${name} deleted`);
	await expect(link(page, name)).toHaveCount(0);
	await snackbar(page).getByRole('button', { name: 'Undo' }).click();
	await expect(link(page, name)).toBeVisible();
});
