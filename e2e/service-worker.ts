import type { Page } from '@playwright/test';

/** Waits until the service worker is active and controls the page. */
export async function waitForServiceWorker(page: Page) {
	await page.waitForFunction(async () => {
		const registration = await navigator.serviceWorker.ready;
		return !!navigator.serviceWorker.controller && registration.active?.state === 'activated';
	});
}
