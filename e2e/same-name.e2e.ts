// The same Exercise name added on two Devices (two browser contexts), one of them offline:
// both are kept, and the later one shows as "Name (2)". All tests share one database, and
// the other browser runs at the same time, so each test uses names that only it writes.
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { OWNER_EMAIL, signIn } from './fake-google/browser.js';
import { waitForServiceWorker } from './service-worker.js';

const field = (page: Page) => page.getByRole('searchbox', { name: 'Search or add' });
const editSheet = (page: Page) => page.getByRole('dialog', { name: 'Edit Exercise' });
const title = (page: Page, name: string) =>
	page.getByRole('main').getByRole('heading', { level: 1, name, exact: true });

/** The next sync of `page` that the server accepts and that sends `text`. */
const syncSending = (page: Page, text: string) =>
	page.waitForResponse(
		(response) =>
			new URL(response.url()).pathname === '/api/sync' &&
			response.status() === 200 &&
			!!response.request().postData()?.includes(text)
	);

/** Adds the Exercise `name` from the field of the open Exercises page, and lands on its page. */
async function addFromField(page: Page, name: string) {
	await field(page).fill(name);
	await page.getByRole('button', { name: `+ Add “${name}” as a new Exercise` }).click();
	const sheet = page.getByRole('dialog', { name: 'New Exercise' });
	await sheet.getByRole('button', { name: /^Primary muscle/ }).click();
	await page
		.getByRole('dialog', { name: 'Primary muscle' })
		.getByRole('button', { name: 'Abs', exact: true })
		.click();
	await sheet.getByRole('button', { name: 'Save' }).click();
	await expect(title(page, name)).toBeVisible();
}

test('the same name added on two Devices shows "(2)" on the later one, until it is renamed', async ({
	browser
}, testInfo) => {
	const name = `Plank ${testInfo.project.name} ${crypto.randomUUID().slice(0, 6)}`;
	const renamed = `Weighted ${name}`;
	const contexts: BrowserContext[] = [await browser.newContext(), await browser.newContext()];
	try {
		const [a, b] = await Promise.all(contexts.map((context) => context.newPage()));
		for (const page of [a, b]) {
			await signIn(page);
			await expect(page.getByText(OWNER_EMAIL, { exact: true })).toBeVisible();
			await page.goto('/exercises');
			await waitForServiceWorker(page);
			await expect(field(page)).toBeVisible();
		}

		// B goes offline. (Firefox: routes bypass the service worker.)
		await contexts[1].unrouteAll();
		await contexts[1].setOffline(true);

		// A adds the name and sends it. Then B, offline, adds the same name: B's is later.
		const sentByA = syncSending(a, name);
		await addFromField(a, name);
		const aUrl = a.url();
		await sentByA;
		await addFromField(b, name);
		const bUrl = b.url();

		// B comes back: it sends its Exercise and gets A's. A gets B's on its next launch.
		const sentByB = syncSending(b, name);
		await contexts[1].setOffline(false);
		await b.evaluate(() => window.dispatchEvent(new Event('online')));
		await sentByB;

		// Both are kept. B's, the later one, shows "(2)" on both Devices; A's shows plain.
		for (const page of [a, b]) {
			await page.goto(bUrl);
			await expect(title(page, `${name} (2)`)).toBeVisible();
			await page.goto(aUrl);
			await expect(title(page, name)).toBeVisible();
		}

		// "(2)" is only shown, never saved: the shown name is taken, so the field offers no "+ Add".
		await a.goto('/exercises');
		await field(a).fill(`${name} (2)`);
		await expect(a.getByRole('main').getByRole('link', { name: `${name} (2)` })).toBeVisible();
		await expect(a.getByRole('button', { name: /^\+ Add/ })).toHaveCount(0);

		// The edit dialog of the "(2)" one starts from the stored name, with the clash message,
		// and blocks saving until the name is unique.
		await a.goto(bUrl);
		await a.getByRole('main').getByRole('button', { name: 'Edit' }).click();
		const sheet = editSheet(a);
		const save = sheet.getByRole('button', { name: 'Save' });
		const clash = sheet.getByText('Another Exercise already has this name. Names must be unique.');
		await expect(sheet.getByRole('textbox', { name: 'Name' })).toHaveValue(name);
		await expect(clash).toBeVisible();
		await expect(save).toBeEnabled();

		await sheet.getByRole('textbox', { name: 'Name' }).fill(renamed);
		await expect(clash).toBeHidden();
		const sentRename = syncSending(a, renamed);
		await save.click();
		await expect(title(a, renamed)).toBeVisible();
		await sentRename;

		// The rename reaches B, and neither shows "(2)" any more.
		await b.goto(bUrl);
		await expect(title(b, renamed)).toBeVisible();
		await b.goto(aUrl);
		await expect(title(b, name)).toBeVisible();
	} finally {
		await Promise.all(contexts.map((context) => context.close()));
	}
});
