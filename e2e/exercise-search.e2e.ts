import { expect, test } from '@playwright/test';
import { searchBar, searchField, searchFor, searchView } from './search.js';

test('Back from a result returns to search with the same text, then to the page', async ({
	page
}) => {
	await page.goto('/');
	await page
		.getByRole('navigation', { name: 'Main' })
		.getByRole('button', { name: 'Exercises' })
		.click();
	await searchFor(page, 'db incline bench');
	await searchView(page)
		.getByRole('link', { name: /^Dumbbell Incline Bench Press/ })
		.click();
	await expect(
		page.getByRole('heading', { level: 1, name: 'Dumbbell Incline Bench Press' })
	).toBeVisible();
	await expect(searchView(page)).toHaveCount(0);

	await page.goBack();
	await expect(searchField(page)).toHaveValue('db incline bench');
	await expect(
		searchView(page).getByRole('link', { name: /^Dumbbell Incline Bench Press/ })
	).toBeVisible();
	await expect(searchField(page)).not.toBeFocused();

	await page.goBack();
	await expect(searchView(page)).toHaveCount(0);
	await expect(page).toHaveURL(/\/exercises$/);
	await page.goBack();
	await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible();
});

test('Exercises in the navigation bar from a result lands on the page, not on search', async ({
	page
}) => {
	await page.goto('/exercises');
	await searchFor(page, 'db incline bench');
	await searchView(page)
		.getByRole('link', { name: /^Dumbbell Incline Bench Press/ })
		.click();
	await expect(
		page.getByRole('heading', { level: 1, name: 'Dumbbell Incline Bench Press' })
	).toBeVisible();

	await page
		.getByRole('navigation', { name: 'Main' })
		.getByRole('button', { name: 'Exercises' })
		.click();
	await expect(page).toHaveURL(/\/exercises$/);
	await expect(searchBar(page)).toBeVisible();
	await expect(searchView(page)).toHaveCount(0);
	await page.reload();
	await expect(searchView(page)).toHaveCount(0);
});
