// Deleting an Exercise from its page. Nothing refers to an Exercise yet, so every Exercise
// page offers Delete. Signed out, so each test has only the Exercises of its own browser
// context.
import { expect, test } from '@playwright/test';

test('deletes an Exercise after the confirm: it shows nowhere and its name is free', async ({
	page
}) => {
	const name = `Pendulum Squat ${crypto.randomUUID().slice(0, 6)}`;
	const field = page.getByRole('searchbox', { name: 'Search or add' });
	const sheet = page.getByRole('dialog', { name: 'New Exercise' });
	await page.goto('/exercises');
	await field.fill(name);
	await page.getByRole('button', { name: `+ Add “${name}” as a new Exercise` }).click();
	await sheet.getByRole('button', { name: /^Primary muscle/ }).click();
	await sheet.getByRole('button', { name: 'Quads', exact: true }).click();
	await sheet.getByRole('button', { name: 'Add Exercise' }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Archive' })).toHaveCount(0);

	// Cancel keeps it.
	const confirm = page.getByRole('dialog', { name: `Delete ${name}?` });
	await page.getByRole('button', { name: 'Delete' }).click();
	await expect(confirm.getByText('It is not used anywhere.')).toBeVisible();
	await confirm.getByRole('button', { name: 'Cancel' }).click();
	await expect(confirm).toBeHidden();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();

	await page.getByRole('button', { name: 'Delete' }).click();
	await confirm.getByRole('button', { name: 'Delete' }).click();

	// Back on the Exercises page, where nothing shows it any more.
	await expect(page).toHaveURL(/\/exercises$/);
	await expect(page.getByRole('link', { name: /^Added by you/ })).toHaveCount(0);
	await expect(page.getByRole('link', { name: /^Archived/ })).toHaveCount(0);
	await field.fill(name);
	await expect(page.getByText('0 found', { exact: true })).toBeVisible();
	await expect(
		page.getByRole('button', { name: `+ Add “${name}” as a new Exercise` })
	).toBeVisible();
	await field.fill('');
	await page.getByRole('link', { name: /^All Exercises/ }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'All Exercises' })).toBeVisible();
	await expect(page.getByRole('link', { name })).toHaveCount(0);
});
