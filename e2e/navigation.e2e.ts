import { expect, test, type Page } from '@playwright/test';

const menuButton = (page: Page) => page.getByRole('button', { name: 'Menu', exact: true });
const menu = (page: Page) => page.getByRole('dialog', { name: 'Menu' });

async function pick(page: Page, section: string) {
	await menuButton(page).click();
	await menu(page).getByRole('button', { name: section }).click();
	await expect(menu(page)).toBeHidden();
	await expect(page.getByRole('heading', { level: 1, name: section })).toBeVisible();
}

test('Today → menu → Programs → back lands on Today', async ({ page }) => {
	await page.goto('/');
	await pick(page, 'Programs');

	await page.goBack();

	await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();
	await expect(page).toHaveURL('/');
});
