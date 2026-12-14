// The sync status in Settings ("Account & sync"), the ≡ dot, and the storage row.
// What each state shows is in the unit tests (src/lib/sync/status.test.ts); here we check
// the real app shows them.
import { expect, test, type Page } from '@playwright/test';
import { signIn } from './fake-google/browser.js';
import { waitForServiceWorker } from './service-worker.js';

const account = (page: Page) => page.getByRole('region', { name: 'Account & sync' });
const about = (page: Page) => page.getByRole('region', { name: 'About' });
const menuWithDot = (page: Page) => page.getByRole('button', { name: "Menu, changes can't sync" });
const menuWithoutDot = (page: Page) => page.getByRole('button', { name: 'Menu', exact: true });

/**
 * Puts one change in the Device's outbox, as a page that writes would, then reloads so the
 * app reads it. No page writes data yet (Slice 2 is the first), so this writes to the
 * Device's IndexedDB directly. The change is well formed, so the server takes it.
 */
async function addWaitingChange(page: Page) {
	await page.evaluate(async () => {
		// The app opens its database on launch: wait for it, so we never make an empty one.
		while (!(await indexedDB.databases()).some((database) => database.name === 'fitally')) {
			await new Promise((resolve) => setTimeout(resolve, 50));
		}
		const db = await new Promise<IDBDatabase>((resolve, reject) => {
			const opening = indexedDB.open('fitally');
			opening.onsuccess = () => resolve(opening.result);
			opening.onerror = () => reject(new Error(String(opening.error)));
		});
		const read = db.transaction('meta').objectStore('meta').get('deviceId');
		const deviceId = await new Promise<string>((resolve) => {
			read.onsuccess = () => resolve((read.result as { value: string }).value);
		});
		const write = db.transaction('changes', 'readwrite');
		write.objectStore('changes').add({
			changeId: crypto.randomUUID(),
			deviceId,
			recordType: 'e2e-status',
			recordId: crypto.randomUUID(),
			field: 'text',
			value: 'waits in the outbox',
			clock: `${String(Date.now()).padStart(15, '0')}:0000:${deviceId}`,
			outbox: 1
		});
		await new Promise((resolve) => (write.oncomplete = resolve));
		db.close();
	});
}

/** Makes the browser answer `persist()` with `grants`, and say whether it keeps the data. */
async function browserKeepsData(page: Page, grants: boolean) {
	await page.addInitScript((grants) => {
		let kept = false;
		Object.assign(navigator.storage, {
			persisted: () => Promise.resolve(kept),
			persist: () => Promise.resolve((kept = grants))
		});
	}, grants);
}

test('signed in, Settings shows the last sync and that all changes are synced', async ({
	page
}) => {
	await signIn(page);

	await expect(account(page).getByText('Last synced just now', { exact: true })).toBeVisible();
	await expect(account(page).getByText('All changes synced', { exact: true })).toBeVisible();
	await expect(account(page).getByText('Sign in to sync', { exact: true })).toHaveCount(0);
	await expect(menuWithoutDot(page)).toBeVisible();
});

test('signed in and offline, Settings counts the changes waiting and ≡ shows no dot', async ({
	page
}) => {
	await signIn(page);
	await expect(account(page).getByText('All changes synced', { exact: true })).toBeVisible();
	// With a route set, Playwright's Firefox sends navigations past the service worker.
	await page.context().unrouteAll();
	await waitForServiceWorker(page);
	await page.context().setOffline(true);

	await addWaitingChange(page);
	await page.reload();

	await expect(account(page).getByText('1 change waiting', { exact: true })).toBeVisible();
	await expect(account(page).getByText('OFFLINE, TRIES AGAIN LATER')).toBeVisible();
	await expect(account(page).getByText('Last synced just now', { exact: true })).toBeVisible();
	await expect(menuWithoutDot(page)).toBeVisible();
	await expect(menuWithDot(page)).toHaveCount(0);

	// Back online, the change goes up by itself.
	await page.context().setOffline(false);
	await page.evaluate(() => window.dispatchEvent(new Event('online')));
	await expect(account(page).getByText('All changes synced', { exact: true })).toBeVisible();
});

test('signed out, Settings says "Sign in to sync" with the changes waiting, and ≡ shows a dot', async ({
	page
}) => {
	await page.goto('/settings');
	await expect(account(page).getByText('Sign in to sync', { exact: true })).toBeVisible();
	await expect(account(page).getByText('ALL CHANGES SYNCED', { exact: true })).toBeVisible();
	await expect(menuWithoutDot(page)).toBeVisible();

	await addWaitingChange(page);
	await page.reload();

	await expect(account(page).getByText('Sign in to sync', { exact: true })).toBeVisible();
	await expect(account(page).getByText('1 CHANGE WAITING', { exact: true })).toBeVisible();
	await expect(menuWithDot(page)).toBeVisible();
});

test('the storage row shows when the browser refuses to keep the data', async ({ page }) => {
	await browserKeepsData(page, false);
	await page.goto('/settings');

	await expect(
		about(page).getByText('Storage: this browser may clear data', { exact: true })
	).toBeVisible();
	// Still refused on the next launch, when the browser is not asked again.
	await page.reload();
	await expect(
		about(page).getByText('Storage: this browser may clear data', { exact: true })
	).toBeVisible();
});

test('the storage row does not show when the browser keeps the data', async ({ page }) => {
	await browserKeepsData(page, true);
	await page.goto('/settings');

	await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
	await expect(about(page).getByText('Version', { exact: true })).toBeVisible();
	await expect(page.getByText('Storage: this browser may clear data')).toHaveCount(0);
});
