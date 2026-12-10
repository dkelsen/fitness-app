import { expect, test, type Page } from '@playwright/test';
import { OWNER_EMAIL, signIn } from './fake-google/browser.js';

const account = (page: Page) => page.getByRole('region', { name: 'Account & sync' });

test('sign in → Settings shows the email and the menu shows SIGNED IN', async ({ page }) => {
	await signIn(page);

	await expect(account(page).getByText(OWNER_EMAIL, { exact: true })).toBeVisible();
	await expect(account(page).getByText('SIGNED IN WITH GOOGLE', { exact: true })).toBeVisible();
	await expect(account(page).getByText('ON', { exact: true })).toBeVisible();
	await expect(account(page).getByText('Sync status', { exact: true })).toBeVisible();
	await expect(account(page).getByText('—', { exact: true })).toBeVisible();
	await expect(account(page).getByRole('button', { name: 'Sign out' })).toBeVisible();

	await page.getByRole('button', { name: 'Menu', exact: true }).click();
	await expect(
		page.getByRole('dialog', { name: 'Menu' }).getByRole('button', { name: 'Settings' })
	).toContainText('SIGNED IN');
	await expect(
		page.getByRole('dialog', { name: 'Menu' }).getByRole('button', { name: 'Settings' })
	).not.toContainText('NOT SIGNED IN');
});
