// The "Search or add…" field on the list pages: All Exercises, a Muscle Group, Added by you
// and Archived. It searches every Exercise, the page's own first. Signed out, so each test
// has only the Exercises of its own browser context.
import { expect, test, type Page } from '@playwright/test';

const field = (page: Page) => page.getByRole('searchbox', { name: 'Search or add' });
const sheet = (page: Page) => page.getByRole('dialog', { name: 'New Exercise' });
const part = (page: Page, name: string) => page.getByRole('region', { name, exact: true });
const addRow = (page: Page) => page.getByRole('button', { name: /as a new Exercise$/ });

test('a Muscle Group page finds its own matches first, then the other Muscle Groups', async ({
	page
}) => {
	await page.goto('/exercises/arms');
	await expect(page.getByRole('heading', { level: 1, name: 'Arms' })).toBeVisible();

	await field(page).fill('cable curl');

	const here = part(page, 'On this page');
	await expect(here.getByRole('link', { name: /^Cable Curl/ })).toBeVisible();
	await expect(here.getByRole('link', { name: /Leg Curl/ })).toHaveCount(0);
	await expect(part(page, 'Biceps')).toHaveCount(0);

	await field(page).fill('lying leg curl');
	await expect(here).toHaveCount(0);
	await expect(
		part(page, 'Elsewhere').getByRole('link', { name: /^Lying Leg Curl/ })
	).toBeVisible();
	// It exists, on the Legs page: no add row.
	await expect(addRow(page)).toHaveCount(0);

	await field(page).fill('');
	await expect(part(page, 'Biceps').getByRole('link', { name: /^Cable Curl/ })).toBeVisible();
});

test('All Exercises adds a new Exercise from its field and opens its page', async ({ page }) => {
	const name = `Landmine Curl ${crypto.randomUUID().slice(0, 6)}`;
	await page.goto('/exercises/all');
	await expect(page.getByRole('heading', { level: 1, name: 'All Exercises' })).toBeVisible();

	await field(page).fill(name);
	await page.getByRole('button', { name: `+ Add “${name}” as a new Exercise` }).click();
	await sheet(page)
		.getByRole('button', { name: /^Primary muscle/ })
		.click();
	await page
		.getByRole('dialog', { name: 'Primary muscle' })
		.getByRole('button', { name: 'Biceps', exact: true })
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
	await field(page).fill(name);
	await addRow(page).click();
	await sheet(page)
		.getByRole('button', { name: /^Primary muscle/ })
		.click();
	await page
		.getByRole('dialog', { name: 'Primary muscle' })
		.getByRole('button', { name: 'Biceps', exact: true })
		.click();
	await sheet(page).getByRole('button', { name: 'Save' }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();

	await page.goto('/exercises/added');
	await field(page).fill('curl');
	await expect(
		part(page, 'On this page').getByRole('link', { name: /^Zercher Curl/ })
	).toBeVisible();
	await expect(part(page, 'Elsewhere').getByRole('link', { name: /^Barbell Curl/ })).toBeVisible();
});

test('Archived has the field but no add row', async ({ page }) => {
	await page.goto('/exercises/archived');
	await expect(page.getByRole('heading', { level: 1, name: 'Archived' })).toBeVisible();

	await page
		.getByRole('searchbox', { name: 'Search Exercises', exact: true })
		.fill(`Nothing Like This ${crypto.randomUUID().slice(0, 6)}`);

	await expect(page.getByText('0 found')).toBeVisible();
	await expect(addRow(page)).toHaveCount(0);
});
