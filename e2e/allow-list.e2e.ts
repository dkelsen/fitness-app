import { expect, test, type Page } from '@playwright/test';
import { ELSEWHERE, comeFromElsewhere } from './elsewhere.js';
import { OWNER_EMAIL, signIn } from './fake-google/browser.js';

const account = (page: Page) => page.getByRole('region', { name: 'Account & sync' });

test('sign in with the allowed email in different capitals → signed in', async ({ page }) => {
	await signIn(page, 'Owner@Example.COM');

	await expect(account(page).getByText(OWNER_EMAIL, { exact: true })).toBeVisible();
	await expect(account(page).getByText('SIGNED IN WITH GOOGLE', { exact: true })).toBeVisible();
});

const deniedSheet = (page: Page) =>
	page.getByRole('dialog', { name: "This account can't sync here" });

async function signInWithAnotherAccount(page: Page) {
	await signIn(page, 'someone.else@example.com');
	await expect(deniedSheet(page)).toBeVisible();
}

test('sign in with another email → back on Settings, signed out, with the denied sheet', async ({
	page
}) => {
	await signInWithAnotherAccount(page);

	await expect(deniedSheet(page)).toContainText(
		'This deployment belongs to one Google account. Your data on this phone is unaffected.'
	);
	await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
	await expect(account(page).getByText('Not signed in', { exact: true })).toBeVisible();
	await expect(page.getByText('someone.else@example.com')).toHaveCount(0);
});

test('back with the denied sheet open closes it and Settings stays', async ({ page }) => {
	await signInWithAnotherAccount(page);

	await page.goBack();

	await expect(deniedSheet(page)).toBeHidden();
	await expect(page).toHaveURL(/\/settings$/);
	await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
	await expect(account(page).getByText('Not signed in', { exact: true })).toBeVisible();
});

test('sign in with another email → back closes the sheet, back again lands on Today', async ({
	page
}) => {
	await comeFromElsewhere(page);
	await signInWithAnotherAccount(page);
	await page.goBack();
	await expect(deniedSheet(page)).toBeHidden();

	await page.goBack();

	await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();
	await expect(page).toHaveURL('/');
	await page.goBack();
	await expect(page).toHaveURL(ELSEWHERE);
});
