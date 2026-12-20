import { expect, test } from '@playwright/test';
import { addFab, searchBar, searchField, searchFor, searchView } from './search.js';

const dialog = (page: import('@playwright/test').Page) =>
	page.getByRole('dialog', { name: 'New Exercise' });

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

test('the FAB sits at the lower right above the navigation bar and opens an empty add dialog', async ({
	page
}) => {
	await page.goto('/exercises/all');
	await expect(addFab(page)).toBeVisible();
	const fab = await addFab(page).boundingBox();
	const nav = await page.getByRole('navigation', { name: 'Main' }).boundingBox();
	const size = page.viewportSize()!;
	expect(fab!.x + fab!.width).toBeGreaterThan(size.width - 24);
	expect(fab!.y + fab!.height).toBeLessThanOrEqual(nav!.y);
	expect(fab!.width).toBe(56);
	expect(fab!.height).toBe(56);
	await expect(addFab(page)).toHaveAccessibleName('Add Exercise');

	const tip = page.getByTestId('fab-tooltip');
	await expect(tip).toHaveCount(0);
	await addFab(page).hover();
	await expect(tip).toHaveText('Add Exercise');
	await page.mouse.move(0, 0);
	await expect(tip).toHaveCount(0, { timeout: 3000 });
	await addFab(page).focus();
	await page.keyboard.press('Shift+Tab');
	await page.keyboard.press('Tab');
	await expect(addFab(page)).toBeFocused();
	await expect(tip).toBeVisible();

	await page.locator('#page-scroll').evaluate((element) => element.scrollBy(0, 600));
	expect(await addFab(page).boundingBox()).toEqual(fab);
	await expect(page.locator('header').first()).toHaveCSS('background-color', 'rgb(27, 29, 34)');

	await addFab(page).click();
	await expect(dialog(page)).toBeVisible();
	await expect(dialog(page).getByRole('textbox', { name: 'Name' })).toHaveValue('');
	await page.goBack();
	await expect(dialog(page)).toHaveCount(0);
	await expect(addFab(page)).toBeVisible();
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
