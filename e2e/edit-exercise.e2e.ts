import { expect, test, type Page } from '@playwright/test';
import { addExercise } from './exercises.js';

const editSheet = (page: Page) => page.getByRole('dialog', { name: 'Edit Exercise' });
const discard = (page: Page) => page.getByRole('alertdialog', { name: 'Discard changes?' });
const title = (page: Page, name: string) =>
	page.getByRole('main').getByRole('heading', { level: 1, name, exact: true });

const uniqueName = (base: string) => `${base} ${crypto.randomUUID().slice(0, 6)}`;

async function openEdit(page: Page) {
	await page.getByRole('main').getByRole('button', { name: 'Edit' }).click();
	await expect(editSheet(page)).toBeVisible();
}

test('Back with changes asks "Discard changes?" and keeps them; Back again keeps editing', async ({
	page
}) => {
	const name = uniqueName('Hack Squat');
	await addExercise(page, name, 'Quads');
	await openEdit(page);
	await editSheet(page).getByRole('button', { name: 'Seconds held' }).click();
	await editSheet(page).getByRole('textbox', { name: 'Name' }).fill(`${name} Slow`);

	await page.goBack();
	await expect(discard(page)).toBeVisible();
	await page.goBack();

	await expect(discard(page)).toBeHidden();
	await expect(editSheet(page).getByRole('textbox', { name: 'Name' })).toHaveValue(`${name} Slow`);
	await expect(editSheet(page).getByRole('button', { name: 'Seconds held' })).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	await page.goBack();
	await discard(page).getByRole('button', { name: 'Discard' }).click();
	await expect(editSheet(page)).toBeHidden();
	await expect(title(page, name)).toBeVisible();
	await page.goBack();
	await expect(page).toHaveURL(/\/exercises$/);
});
