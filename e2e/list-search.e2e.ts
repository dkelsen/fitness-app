import { expect, test, type Page } from '@playwright/test';
import { addFromSearch, searchFor } from './search.js';

const sheet = (page: Page) => page.getByRole('dialog', { name: 'New Exercise' });
const part = (page: Page, name: string) => page.getByRole('region', { name, exact: true });
const addRow = (page: Page) => addFromSearch(page);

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

test('Added by you searches too, and finds the starters elsewhere', async ({ page }) => {
	const name = `Zercher Curl ${crypto.randomUUID().slice(0, 6)}`;
	await page.goto('/exercises/all');
	await searchFor(page, name);
	await addRow(page).click();
	await sheet(page)
		.getByRole('button', { name: /^Primary muscle/ })
		.click();
	await page
		.getByRole('dialog', { name: 'Primary muscle' })
		.getByRole('radio', { name: 'Biceps', exact: true })
		.click();
	await sheet(page).getByRole('button', { name: 'Save' }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();

	await page.goto('/exercises/added');
	await searchFor(page, 'curl');
	await expect(
		part(page, 'On this page').getByRole('link', { name: /^Zercher Curl/ })
	).toBeVisible();
	await expect(part(page, 'Elsewhere').getByRole('link', { name: /^Barbell Curl/ })).toBeVisible();
});

test('Archived has search but no add button', async ({ page }) => {
	await page.goto('/exercises/archived');
	await expect(page.getByRole('heading', { level: 1, name: 'Archived' })).toBeVisible();

	await searchFor(page, `Nothing Like This ${crypto.randomUUID().slice(0, 6)}`);

	await expect(page.getByText(/^No Exercise matches “Nothing Like This/)).toBeVisible();
	await expect(addRow(page)).toHaveCount(0);
});
