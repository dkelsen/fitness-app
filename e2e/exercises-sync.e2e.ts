// Exercises sync between two Devices (two browser contexts), signed in as the Owner. They
// took over this job from the Sync check page, which is gone. All tests share one
// database, and the other browser runs at the same time, so each test uses names that
// only it writes.
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { OWNER_EMAIL, signIn } from './fake-google/browser.js';

/** The next sync of `page` that the server accepts and that sends `text`. */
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

/** Adds the Exercise `name` from the Exercises page, with "Side delts" as its primary Muscle. */
async function addExercise(page: Page, name: string) {
	await page.goto('/exercises');
	await page.getByRole('searchbox', { name: 'Search or add' }).fill(name);
	await page.getByRole('button', { name: `+ Add “${name}” as a new Exercise` }).click();
	const sheet = page.getByRole('dialog', { name: 'New Exercise' });
	await sheet.getByRole('button', { name: /^Primary muscle/ }).click();
	await page
		.getByRole('dialog', { name: 'Primary muscle' })
		.getByRole('button', { name: 'Side delts', exact: true })
		.click();
	await sheet.getByRole('button', { name: 'Save' }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
}

/** The row of the Exercise `name` in All Exercises. */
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

		// A adds the Exercise; B gets it on its next launch.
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

test('the old Sync check URL shows not found', async ({ page }) => {
	await page.goto('/sync-check');

	await expect(page.getByRole('heading', { level: 1, name: 'Nothing here' })).toBeVisible();
	await expect(page.getByRole('heading', { level: 1, name: 'Sync check' })).toHaveCount(0);
});

test('the old Sync check endpoint is gone', async ({ request }) => {
	// An unknown URL gets the app, which shows "Nothing here": no JSON answer any more.
	const response = await request.get('/api/sync-check');

	expect(response.headers()['content-type']).not.toContain('application/json');
	expect(await response.text()).not.toContain('"on"');
});
