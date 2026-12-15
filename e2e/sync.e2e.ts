// Sync runs by itself in the real app. What each trigger does is in the unit tests
// (src/lib/sync/auto-sync.test.ts); here we check the app starts it at all.
import { expect, test, type Page } from '@playwright/test';
import { OWNER_EMAIL, signIn } from './fake-google/browser.js';

const isSync = (url: string) => new URL(url).pathname === '/api/sync';
const nextSync = (page: Page) => page.waitForResponse((response) => isSync(response.url()));

test('the app syncs right after sign-in, and on each launch, with no button pressed', async ({
	page
}) => {
	const afterSignIn = nextSync(page);
	await signIn(page);
	await expect(page.getByText(OWNER_EMAIL, { exact: true })).toBeVisible();
	expect((await afterSignIn).status()).toBe(200);

	const onLaunch = nextSync(page);
	await page.goto('/');
	expect((await onLaunch).status()).toBe(200);
});

test('signed out, the app sends no sync', async ({ page }) => {
	const syncs: string[] = [];
	page.on('request', (request) => {
		if (isSync(request.url())) syncs.push(request.url());
	});

	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible();
	await page.evaluate(() => window.dispatchEvent(new Event('online')));
	await page.waitForTimeout(500);

	expect(syncs).toEqual([]);
});
