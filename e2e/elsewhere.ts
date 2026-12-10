import type { Page } from '@playwright/test';

/** A page from another site, which comes before the app in history, as a home screen would. */
export const ELSEWHERE = 'http://elsewhere.test/';

/** Opens ELSEWHERE, so a test can check that back leaves the app. */
export async function comeFromElsewhere(page: Page) {
	await page.route(ELSEWHERE, (route) => route.fulfill({ contentType: 'text/html', body: '' }));
	await page.goto(ELSEWHERE);
}
