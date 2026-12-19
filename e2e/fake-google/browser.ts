import { expect, type BrowserContext, type Page } from '@playwright/test';
import { fakeCode, type FakeAccount } from './server.js';

export const OWNER_EMAIL = 'owner@example.com';

export async function pickGoogleAccount(context: BrowserContext, account: FakeAccount) {
	await context.route(/^https:\/\/[^/]*\.(google|googleapis|gstatic)\.com\//, (route) =>
		route.abort()
	);
	await context.route('https://accounts.google.com/**', async (route) => {
		const request = new URL(route.request().url());
		const callback = new URL(request.searchParams.get('redirect_uri') ?? '');
		callback.searchParams.set('code', fakeCode(account));
		callback.searchParams.set('state', request.searchParams.get('state') ?? '');
		await route.fulfill({ status: 302, headers: { location: callback.href } });
	});
}

export async function signIn(page: Page, email = OWNER_EMAIL) {
	await pickGoogleAccount(page.context(), { email });
	await page.goto('/settings');
	await page.getByRole('button', { name: 'Sign in with Google to sync' }).click();
	await expect(page).toHaveURL(/\/settings/);
}
