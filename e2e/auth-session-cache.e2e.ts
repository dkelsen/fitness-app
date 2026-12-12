// The auth session state is kept on the device, so losing signal never looks like signing out.
import { expect, test, type Page } from '@playwright/test';
import { OWNER_EMAIL, signIn } from './fake-google/browser.js';
import { waitForServiceWorker } from './service-worker.js';

const account = (page: Page) => page.getByRole('region', { name: 'Account & sync' });
const menuSettings = (page: Page) =>
	page.getByRole('dialog', { name: 'Menu' }).getByRole('button', { name: 'Settings' });

/** Reloads Settings with no network, as when the device has no signal. */
async function reloadOffline(page: Page) {
	// With a route set, Playwright's Firefox sends navigations past the service worker,
	// so an offline reload fails. The fake Google's routes are not needed any more.
	await page.context().unrouteAll();
	await waitForServiceWorker(page);
	await page.context().setOffline(true);
	await page.reload();
	await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
}

test('signed in, offline and reload → still shown as signed in', async ({ page }) => {
	await signIn(page);
	await expect(account(page).getByText(OWNER_EMAIL, { exact: true })).toBeVisible();

	await reloadOffline(page);

	await expect(account(page).getByText(OWNER_EMAIL, { exact: true })).toBeVisible();
	await expect(account(page).getByText('ON', { exact: true })).toBeVisible();
	await page.getByRole('button', { name: 'Menu', exact: true }).click();
	await expect(menuSettings(page)).toContainText('SIGNED IN');
	await expect(menuSettings(page)).not.toContainText('NOT SIGNED IN');
});

test('signed out, offline and reload → shown as signed out', async ({ page }) => {
	await signIn(page);
	await account(page).getByRole('button', { name: 'Sign out' }).click();
	await page
		.getByRole('dialog', { name: 'Sign out?' })
		.getByRole('button', { name: 'Sign out' })
		.click();
	await expect(account(page).getByText('Not signed in', { exact: true })).toBeVisible();

	await reloadOffline(page);

	await expect(account(page).getByText('Not signed in', { exact: true })).toBeVisible();
	await expect(account(page).getByText(OWNER_EMAIL, { exact: true })).toHaveCount(0);
	await page.getByRole('button', { name: 'Menu', exact: true }).click();
	await expect(menuSettings(page)).toContainText('NOT SIGNED IN');
});

test('the server says signed out → the device forgets the auth session', async ({ page }) => {
	await signIn(page);
	await expect(account(page).getByText(OWNER_EMAIL, { exact: true })).toBeVisible();

	// The auth session ended on the server's side, for example it expired.
	await page.context().clearCookies();
	await page.reload();
	await expect(account(page).getByText('Not signed in', { exact: true })).toBeVisible();

	await reloadOffline(page);
	await expect(account(page).getByText('Not signed in', { exact: true })).toBeVisible();
});

test('the server says signed in → the device remembers the auth session', async ({ page }) => {
	await signIn(page);
	await expect(account(page).getByText(OWNER_EMAIL, { exact: true })).toBeVisible();

	// The device lost what it knew, but the auth session is still valid.
	await page.evaluate(() => localStorage.clear());
	await page.reload();
	await expect(account(page).getByText(OWNER_EMAIL, { exact: true })).toBeVisible();

	await reloadOffline(page);
	await expect(account(page).getByText(OWNER_EMAIL, { exact: true })).toBeVisible();
});
