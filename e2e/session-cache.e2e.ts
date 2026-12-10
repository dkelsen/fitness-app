// The session state is kept on the device, so losing signal never looks like signing out.
import { expect, test, type Page } from '@playwright/test';
import { OWNER_EMAIL, signIn } from './fake-google/browser.js';
import { waitForServiceWorker } from './service-worker.js';

const account = (page: Page) => page.getByRole('region', { name: 'Account & sync' });
const menuSettings = (page: Page) =>
	page.getByRole('dialog', { name: 'Menu' }).getByRole('button', { name: 'Settings' });

test('signed in, offline and reload → still shown as signed in', async ({ page, context }) => {
	await signIn(page);
	await expect(account(page).getByText(OWNER_EMAIL, { exact: true })).toBeVisible();
	// With a route set, Playwright's Firefox sends navigations past the service worker,
	// so an offline reload fails. The fake Google's routes are not needed any more.
	await context.unrouteAll();
	await waitForServiceWorker(page);

	await context.setOffline(true);
	await page.reload();

	await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
	await expect(account(page).getByText(OWNER_EMAIL, { exact: true })).toBeVisible();
	await expect(account(page).getByText('ON', { exact: true })).toBeVisible();
	await page.getByRole('button', { name: 'Menu', exact: true }).click();
	await expect(menuSettings(page)).toContainText('SIGNED IN');
	await expect(menuSettings(page)).not.toContainText('NOT SIGNED IN');
});
