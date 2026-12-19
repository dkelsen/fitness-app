import { expect, test, type Page } from '@playwright/test';
import { OWNER_EMAIL, signIn } from './fake-google/browser.js';
import { goOffline } from './offline.js';
import { waitForServiceWorker } from './service-worker.js';

const account = (page: Page) => page.getByRole('region', { name: 'Account & sync' });

async function reloadOffline(page: Page) {
	await waitForServiceWorker(page);
	await goOffline(page.context());
	await page.reload();
	await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
}

test('signed in, offline and reload → still shown as signed in', async ({ page }) => {
	await signIn(page);
	await expect(account(page).getByText(OWNER_EMAIL, { exact: true })).toBeVisible();

	await reloadOffline(page);

	await expect(account(page).getByText(OWNER_EMAIL, { exact: true })).toBeVisible();
	await expect(account(page).getByText('ON', { exact: true })).toBeVisible();
	await expect(account(page).getByText('SIGNED IN WITH GOOGLE', { exact: true })).toBeVisible();
	await expect(account(page).getByText('Not signed in', { exact: true })).toHaveCount(0);
});

test('signed out, offline and reload → shown as signed out', async ({ page }) => {
	await signIn(page);
	await account(page).getByRole('button', { name: 'Sign out' }).click();
	await page
		.getByRole('alertdialog', { name: 'Sign out?' })
		.getByRole('button', { name: 'Sign out' })
		.click();
	await expect(account(page).getByText('Not signed in', { exact: true })).toBeVisible();

	await reloadOffline(page);

	await expect(account(page).getByText('Not signed in', { exact: true })).toBeVisible();
	await expect(account(page).getByText(OWNER_EMAIL, { exact: true })).toHaveCount(0);
	await expect(account(page).getByText('SIGNED IN WITH GOOGLE', { exact: true })).toHaveCount(0);
});

test('the server says signed out → the device forgets the auth session', async ({ page }) => {
	await signIn(page);
	await expect(account(page).getByText(OWNER_EMAIL, { exact: true })).toBeVisible();

	await page.context().clearCookies();
	await page.reload();
	await expect(account(page).getByText('Not signed in', { exact: true })).toBeVisible();

	await reloadOffline(page);
	await expect(account(page).getByText('Not signed in', { exact: true })).toBeVisible();
});

test('the server says signed in → the device remembers the auth session', async ({ page }) => {
	await signIn(page);
	await expect(account(page).getByText(OWNER_EMAIL, { exact: true })).toBeVisible();

	await page.evaluate(() => localStorage.clear());
	await page.reload();
	await expect(account(page).getByText(OWNER_EMAIL, { exact: true })).toBeVisible();

	await reloadOffline(page);
	await expect(account(page).getByText(OWNER_EMAIL, { exact: true })).toBeVisible();
});
