import { expect, test, type Page } from '@playwright/test';
import { ELSEWHERE, comeFromElsewhere } from './elsewhere.js';
import { OWNER_EMAIL, signIn } from './fake-google/browser.js';

const account = (page: Page) => page.getByRole('region', { name: 'Account & sync' });

test('sign in → Settings shows the email and is the current destination', async ({ page }) => {
	await signIn(page);

	await expect(account(page).getByText(OWNER_EMAIL, { exact: true })).toBeVisible();
	await expect(account(page).getByText('Signed in with Google', { exact: true })).toBeVisible();
	await expect(account(page).getByText('ON', { exact: true })).toBeVisible();
	await expect(account(page).getByText('Last synced just now', { exact: true })).toBeVisible();
	await expect(account(page).getByText('All changes synced', { exact: true })).toBeVisible();
	await expect(account(page).getByRole('button', { name: 'Sign out' })).toBeVisible();

	const settings = page
		.getByRole('navigation', { name: 'Main' })
		.getByRole('button', { name: 'Settings' });
	await expect(settings).toHaveAttribute('aria-current', 'page');
	await expect(account(page).getByText('Not signed in', { exact: true })).toHaveCount(0);
});

test('sign in → back lands on Home, and back again leaves the app', async ({ page }) => {
	await comeFromElsewhere(page);
	await signIn(page);
	await expect(account(page).getByText(OWNER_EMAIL, { exact: true })).toBeVisible();

	await page.goBack();

	await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible();
	await expect(page).toHaveURL('/');
	await page.goBack();
	await expect(page).toHaveURL(ELSEWHERE);
});

const signOutDialog = (page: Page) => page.getByRole('alertdialog', { name: 'Sign out?' });

async function openSignOutDialog(page: Page) {
	await signIn(page);
	await account(page).getByRole('button', { name: 'Sign out' }).click();
	await expect(signOutDialog(page)).toBeVisible();
	await expect(signOutDialog(page)).toContainText(
		'Your data stays on this Device. It stops syncing until you sign in again.'
	);
}

test('sign out → confirmation dialog → signed out', async ({ page }) => {
	await openSignOutDialog(page);

	await signOutDialog(page).getByRole('button', { name: 'Sign out' }).click();

	await expect(signOutDialog(page)).toBeHidden();
	await expect(account(page).getByText('Not signed in', { exact: true })).toBeVisible();
	await page.reload();
	await expect(account(page).getByText('Not signed in', { exact: true })).toBeVisible();
	await expect(account(page).getByText(OWNER_EMAIL, { exact: true })).toHaveCount(0);
});

test('every page works signed out, with no redirect to sign in', async ({ page }) => {
	for (const [path, title] of [
		['/', 'Home'],
		['/programs', 'Programs'],
		['/exercises', 'Exercises'],
		['/progress', 'Progress'],
		['/settings', 'Settings']
	]) {
		await page.goto(path);
		await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
		await expect(page).toHaveURL(path);
	}
	await expect(account(page).getByText('Not signed in', { exact: true })).toBeVisible();
});
