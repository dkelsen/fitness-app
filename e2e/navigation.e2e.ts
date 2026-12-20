import { expect, test, type Page } from '@playwright/test';
import { ELSEWHERE, comeFromElsewhere } from './elsewhere.js';
import { addFab } from './search.js';

const nav = (page: Page) => page.getByRole('navigation', { name: 'Main' });
const destination = (page: Page, name: string) =>
	nav(page).getByRole('button', { name: new RegExp(`^${name}`) });

async function pick(page: Page, name: string) {
	await destination(page, name).click();
	await expect(destination(page, name)).toHaveAttribute('aria-current', 'page');
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
}

test('Home → Programs → History → back lands on Home, and back again leaves the app', async ({
	page
}) => {
	await comeFromElsewhere(page);
	await page.goto('/');
	await pick(page, 'Programs');
	await pick(page, 'History');

	await page.goBack();

	await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible();
	await expect(page).toHaveURL('/');
	await page.goBack();
	await expect(page).toHaveURL(ELSEWHERE);
});

test('back with a dialog open closes it and the page stays', async ({ page }) => {
	const dialog = page.getByRole('dialog', { name: 'New Exercise' });
	await page.goto('/');
	await pick(page, 'Exercises');
	await addFab(page).click();
	await expect(dialog).toBeVisible();

	await page.goBack();

	await expect(dialog).toBeHidden();
	await expect(page.getByRole('heading', { level: 1, name: 'Exercises' })).toBeVisible();
	await page.goBack();
	await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible();
});
