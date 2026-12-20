import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { OWNER_EMAIL, signIn } from './fake-google/browser.js';
import { addExercise } from './exercises.js';

const syncSending = (page: Page, text: string) =>
	page.waitForResponse(
		(response) =>
			new URL(response.url()).pathname === '/api/sync' &&
			response.status() === 200 &&
			!!response.request().postData()?.includes(text)
	);

async function signInAndWait(page: Page) {
	await signIn(page);
	await expect(page.getByText(OWNER_EMAIL, { exact: true })).toBeVisible();
}

const row = (page: Page, name: string) =>
	page.getByRole('region', { name: name[0] }).getByRole('link', { name });

test('an Exercise added on one Device shows on the other', async ({ browser }, testInfo) => {
	const name = `Lateral Raise ${testInfo.project.name} ${crypto.randomUUID().slice(0, 8)}`;
	const contexts: BrowserContext[] = [await browser.newContext(), await browser.newContext()];
	try {
		const [a, b] = await Promise.all(contexts.map((context) => context.newPage()));
		await signInAndWait(a);
		await signInAndWait(b);
		await b.goto('/exercises/all');
		await expect(b.getByRole('heading', { level: 1, name: 'All Exercises' })).toBeVisible();
		await expect(row(b, name)).toHaveCount(0);

		const sent = syncSending(a, name);
		await addExercise(a, name);
		await sent;
		await b.reload();

		await expect(row(b, name)).toBeVisible();
		await expect(row(b, name)).toContainText('Side delts');
		await row(b, name).click();
		await expect(b.getByRole('heading', { level: 1, name })).toBeVisible();
	} finally {
		await Promise.all(contexts.map((context) => context.close()));
	}
});
