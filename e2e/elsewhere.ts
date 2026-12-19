import type { Page } from '@playwright/test';

export const ELSEWHERE = 'http://elsewhere.test/';

export async function comeFromElsewhere(page: Page) {
	await page.route(ELSEWHERE, (route) => route.fulfill({ contentType: 'text/html', body: '' }));
	await page.goto(ELSEWHERE);
}
