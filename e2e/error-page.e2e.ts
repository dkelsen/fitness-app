import { expect, test, type Page } from '@playwright/test';
import { ELSEWHERE, comeFromElsewhere } from './elsewhere.js';

const goToHome = (page: Page) => page.getByRole('button', { name: 'Go to Home' });
const home = (page: Page) => page.getByRole('heading', { level: 1, name: 'Home' });

test('opened at an unknown URL → Go to Home → back leaves the app', async ({ page }) => {
	await comeFromElsewhere(page);
	await page.goto('/no-such-page');
	await expect(page.getByRole('heading', { level: 1, name: 'Nothing here' })).toBeVisible();
	await expect(page.getByRole('main')).toContainText("This page doesn't exist.");
	await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();

	await goToHome(page).click();

	await expect(home(page)).toBeVisible();
	await expect(page).toHaveURL('/');
	await page.goBack();
	await expect(page).toHaveURL(ELSEWHERE);
});
