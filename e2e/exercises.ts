import { expect, type Page } from '@playwright/test';
import { addFromSearch, searchFor } from './search.js';

export async function addExercise(page: Page, name: string, primary = 'Side delts') {
	const sheet = page.getByRole('dialog', { name: 'New Exercise' });
	await page.goto('/exercises');
	await searchFor(page, name);
	await addFromSearch(page, name).click();
	await sheet.getByRole('button', { name: /^Primary muscle/ }).click();
	await page
		.getByRole('dialog', { name: 'Primary muscle' })
		.getByRole('radio', { name: primary, exact: true })
		.click();
	await sheet.getByRole('button', { name: 'Save' }).click();
	await expect(
		page.getByRole('main').getByRole('heading', { level: 1, name, exact: true })
	).toBeVisible();
}
