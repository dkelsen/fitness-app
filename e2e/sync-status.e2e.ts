import { expect, test, type Page } from '@playwright/test';
import { goOffline } from './offline.js';
import { addFromSearch, searchFor } from './search.js';
import { signIn } from './fake-google/browser.js';
import { waitForServiceWorker } from './service-worker.js';

const account = (page: Page) => page.getByRole('region', { name: 'Account & sync' });
const nav = (page: Page) => page.getByRole('navigation', { name: 'Main' });
const settingsWithDot = (page: Page) =>
	nav(page).getByRole('button', { name: "Settings, changes can't sync" });
const settingsWithoutDot = (page: Page) =>
	nav(page).getByRole('button', { name: 'Settings', exact: true });

async function addExercise(page: Page, name: string) {
	await page.goto('/exercises');
	await searchFor(page, name);
	await addFromSearch(page, name).click();
	const sheet = page.getByRole('dialog', { name: 'New Exercise' });
	await sheet.getByRole('button', { name: /^Primary muscle/ }).click();
	await page
		.getByRole('dialog', { name: 'Primary muscle' })
		.getByRole('radio', { name: 'Side delts', exact: true })
		.click();
	await sheet.getByRole('button', { name: 'Save' }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
}

test('signed in and offline, Settings counts the changes waiting and the navigation bar shows no dot', async ({
	page
}, testInfo) => {
	await signIn(page);
	await expect(account(page).getByText('All changes synced', { exact: true })).toBeVisible();
	await waitForServiceWorker(page);
	await goOffline(page.context());

	await addExercise(
		page,
		`Lateral Raise ${testInfo.project.name} ${crypto.randomUUID().slice(0, 8)}`
	);
	await page.goto('/settings');

	await expect(account(page).getByText('5 changes waiting', { exact: true })).toBeVisible();
	await expect(
		account(page).getByText('Offline, tries again later', { exact: true })
	).toBeVisible();
	await expect(account(page).getByText('Last synced just now', { exact: true })).toBeVisible();
	await expect(settingsWithoutDot(page)).toBeVisible();
	await expect(settingsWithDot(page)).toHaveCount(0);

	await page.context().setOffline(false);
	await page.evaluate(() => window.dispatchEvent(new Event('online')));
	await expect(account(page).getByText('All changes synced', { exact: true })).toBeVisible();
});
