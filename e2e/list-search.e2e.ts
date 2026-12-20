import { expect, test, type Page } from '@playwright/test';
import { addFromSearch, searchFor } from './search.js';

const sheet = (page: Page) => page.getByRole('dialog', { name: 'New Exercise' });

test('All Exercises adds a new Exercise from its field and opens its page', async ({ page }) => {
	const name = `Landmine Curl ${crypto.randomUUID().slice(0, 6)}`;
	await page.goto('/exercises/all');
	await expect(page.getByRole('heading', { level: 1, name: 'All Exercises' })).toBeVisible();

	await searchFor(page, name);
	await addFromSearch(page, name).click();
	await sheet(page)
		.getByRole('button', { name: /^Primary muscle/ })
		.click();
	await page
		.getByRole('dialog', { name: 'Primary muscle' })
		.getByRole('radio', { name: 'Biceps', exact: true })
		.click();
	await sheet(page).getByRole('button', { name: 'Save' }).click();

	await expect(sheet(page)).toBeHidden();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
	await page.goBack();
	await expect(page).toHaveURL(/\/exercises\/all$/);
});
