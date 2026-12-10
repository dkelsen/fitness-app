// Tests only. The browser side of the fake Google (see server.ts).
import { expect, type BrowserContext, type Page } from '@playwright/test';
import { fakeCode, type FakeAccount } from './server.js';

/** The account the e2e server allows (ALLOWED_EMAIL in playwright.config.ts). */
export const OWNER_EMAIL = 'owner@example.com';

/**
 * Makes Google's sign-in page pick `account` at once: the redirect to Google goes straight
 * back to the app's callback with a made-up code and the original `state`. Any other
 * request to Google fails, so no test reaches the internet.
 */
export async function pickGoogleAccount(context: BrowserContext, account: FakeAccount) {
	// Playwright tries the handler registered last first, so the catch-all goes first.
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

/** Signs in from Settings with the Google account `email` (the owner by default). */
export async function signIn(page: Page, email = OWNER_EMAIL) {
	await pickGoogleAccount(page.context(), { email });
	await page.goto('/settings');
	await page.getByRole('button', { name: 'Sign in with Google to sync' }).click();
	await expect(page).toHaveURL(/\/settings/);
}
