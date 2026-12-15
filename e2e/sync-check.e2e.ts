// The Sync check page: test notes that sync between two Devices (two browser contexts).
// All tests share one database, and the other browser runs at the same time, so each test
// uses note text that only it writes.
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { OWNER_EMAIL, signIn } from './fake-google/browser.js';
import { freePort, serve } from './serve.js';
import { waitForServiceWorker } from './service-worker.js';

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

async function openSyncCheck(page: Page) {
	await page.goto('/sync-check');
	await expect(page.getByRole('heading', { level: 1, name: 'Sync check' })).toBeVisible();
}

/** The notes (list items) of this test, in the order the page shows them. */
const notes = (page: Page, prefix: string) =>
	page.getByRole('listitem').filter({ hasText: prefix });
/** The text of each note of this test, in the order the page shows them. */
const texts = (page: Page, prefix: string) => page.getByRole('listitem').getByText(prefix);

async function addNote(page: Page, text: string) {
	await page.getByRole('textbox', { name: 'New note' }).fill(text);
	await page.getByRole('button', { name: 'Add' }).click();
}

async function editNote(page: Page, text: string, newText: string) {
	await notes(page, text).getByRole('button', { name: 'Edit' }).click();
	await page.getByRole('textbox', { name: 'Note', exact: true }).fill(newText);
	await page.getByRole('button', { name: 'Save' }).click();
}

test('two Devices show the same notes after one was offline and both edited', async ({
	browser
}, testInfo) => {
	const prefix = `note ${testInfo.project.name} ${crypto.randomUUID().slice(0, 8)}`;
	const contexts: BrowserContext[] = [await browser.newContext(), await browser.newContext()];
	try {
		const [a, b] = await Promise.all(contexts.map((context) => context.newPage()));
		await signInAndWait(a);
		await signInAndWait(b);
		await openSyncCheck(a);
		await openSyncCheck(b);

		// A adds two notes; B gets them on its next launch.
		let sent = syncSending(a, `${prefix} two`);
		await addNote(a, `${prefix} one`);
		await addNote(a, `${prefix} two`);
		await expect(texts(a, prefix)).toHaveText([`${prefix} one`, `${prefix} two`]);
		await sent;
		await b.reload();
		await expect(texts(b, prefix)).toHaveText([`${prefix} one`, `${prefix} two`]);

		// B goes offline. Its page stays open. (Firefox: routes bypass the service worker.)
		await contexts[1].unrouteAll();
		await contexts[1].setOffline(true);

		// A deletes the second note. Both edit the first; B adds a third.
		await notes(a, `${prefix} two`).getByRole('button', { name: 'Delete' }).click();
		sent = syncSending(a, `${prefix} one, edited on A`);
		await editNote(a, `${prefix} one`, `${prefix} one, edited on A`);
		await expect(texts(a, prefix)).toHaveText([`${prefix} one, edited on A`]);
		await sent;
		await editNote(b, `${prefix} one`, `${prefix} one, edited on B`);
		await addNote(b, `${prefix} three`);
		await expect(texts(b, prefix)).toHaveText([
			`${prefix} one, edited on B`,
			`${prefix} two`,
			`${prefix} three`
		]);

		// B comes back: it sends its changes and gets A's.
		sent = syncSending(b, `${prefix} three`);
		await contexts[1].setOffline(false);
		await b.evaluate(() => window.dispatchEvent(new Event('online')));
		await sent;
		await a.reload();

		// The later edit (B's) wins on both, A's delete holds, and B's new note is on both.
		const same = [`${prefix} one, edited on B`, `${prefix} three`];
		await expect(texts(b, prefix)).toHaveText(same);
		await expect(texts(a, prefix)).toHaveText(same);
	} finally {
		await Promise.all(contexts.map((context) => context.close()));
	}
});

test('the Sync check page opens offline, as the server said last time', async ({ page }) => {
	await openSyncCheck(page);
	await waitForServiceWorker(page);

	await page.context().setOffline(true);
	await page.reload();

	await expect(page.getByRole('heading', { level: 1, name: 'Sync check' })).toBeVisible();
	await expect(page.getByRole('textbox', { name: 'New note' })).toBeVisible();
});

test('with SYNC_CHECK off, the Sync check page is not found', async ({ page }) => {
	// The same build, without the setting: SYNC_CHECK is read when the app runs.
	const port = await freePort();
	const stop = await serve('build', port, { SYNC_CHECK: '' });
	try {
		await page.goto(`http://localhost:${port}/sync-check`);

		await expect(page.getByRole('heading', { level: 1, name: 'Nothing here' })).toBeVisible();
		await expect(page.getByRole('heading', { level: 1, name: 'Sync check' })).toHaveCount(0);
		await expect(page.getByRole('textbox', { name: 'New note' })).toHaveCount(0);
	} finally {
		await stop();
	}
});
