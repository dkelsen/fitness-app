import { expect, test } from '@playwright/test';
import {
	addFab,
	addFromSearch,
	closeSearch,
	searchBar,
	searchField,
	searchFor,
	searchView
} from './search.js';

const dialog = (page: import('@playwright/test').Page) =>
	page.getByRole('dialog', { name: 'New Exercise' });

test('the search bar sits at the top of the content and opens search full screen', async ({
	page
}) => {
	await page.goto('/exercises');
	const bar = await searchBar(page).boundingBox();
	const first = await page.getByRole('link', { name: /^Chest/ }).boundingBox();
	expect(bar!.y).toBeLessThan(first!.y);
	expect(bar!.height).toBeGreaterThanOrEqual(48);

	await searchBar(page).click();
	await expect(searchField(page)).toBeFocused();
	const view = await searchView(page).boundingBox();
	const size = page.viewportSize()!;
	expect(view).toEqual({ x: 0, y: 0, width: size.width, height: size.height });
	await expect(searchField(page)).toHaveAttribute('placeholder', 'Search Exercises');
});

test('typing shows results, ✕ clears the text, and Back closes search', async ({ page }) => {
	await page.goto('/exercises');
	await searchFor(page, 'bench');
	await expect(searchView(page).getByRole('link', { name: /^Barbell Bench Press/ })).toBeVisible();
	await expect(searchView(page).getByRole('status')).toContainText('found');

	await searchView(page).getByRole('button', { name: 'Clear search' }).click();
	await expect(searchField(page)).toHaveValue('');
	await expect(searchField(page)).toBeFocused();
	await expect(searchView(page).getByRole('button', { name: 'Clear search' })).toHaveCount(0);

	await searchField(page).fill('row');
	await page.goBack();
	await expect(searchView(page)).toHaveCount(0);
	await expect(page).toHaveURL(/\/exercises$/);
	await expect(searchBar(page)).toBeFocused();

	await searchBar(page).click();
	await page.keyboard.type('row');
	await page.goBack();
	await expect(searchBar(page)).toBeFocused();
	expect(await searchBar(page).evaluate((bar) => bar.matches(':focus-visible'))).toBe(false);

	await searchBar(page).click();
	await expect(searchField(page)).toHaveValue('');
	await page.keyboard.press('Escape');
	await expect(searchView(page)).toHaveCount(0);
	await searchBar(page).click();
	await closeSearch(page);
	await expect(searchView(page)).toHaveCount(0);
});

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
	await expect(searchBar(page)).toBeFocused();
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

test('with no results, "Add “…”" opens the add dialog with the name filled in', async ({
	page
}) => {
	const name = `Zottman Twist ${crypto.randomUUID().slice(0, 6)}`;
	await page.goto('/exercises');
	await searchFor(page, name);
	await expect(searchView(page).getByRole('status')).toContainText(`No Exercise matches “${name}”`);
	await expect(searchView(page).getByText('Nothing found')).toHaveCount(0);

	await addFromSearch(page, name).click();
	await expect(dialog(page).getByRole('textbox', { name: 'Name' })).toHaveValue(name);
	await page.goBack();
	await expect(dialog(page)).toHaveCount(0);
	await expect(searchField(page)).toHaveValue(name);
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
