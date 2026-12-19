import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { goOffline } from './offline.js';
import { OWNER_EMAIL, signIn } from './fake-google/browser.js';
import { waitForServiceWorker } from './service-worker.js';
import { addFromSearch, searchBar, searchFor, searchView } from './search.js';

const editSheet = (page: Page) => page.getByRole('dialog', { name: 'Edit Exercise' });
const title = (page: Page, name: string) =>
	page.getByRole('main').getByRole('heading', { level: 1, name, exact: true });

const syncSending = (page: Page, text: string) =>
	page.waitForResponse(
		(response) =>
			new URL(response.url()).pathname === '/api/sync' &&
			response.status() === 200 &&
			!!response.request().postData()?.includes(text)
	);

async function addFromField(page: Page, name: string) {
	await searchFor(page, name);
	await addFromSearch(page, name).click();
	const sheet = page.getByRole('dialog', { name: 'New Exercise' });
	await sheet.getByRole('button', { name: /^Primary muscle/ }).click();
	await page
		.getByRole('dialog', { name: 'Primary muscle' })
		.getByRole('radio', { name: 'Abs', exact: true })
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
			await expect(searchBar(page)).toBeVisible();
		}

		await goOffline(contexts[1]);

		const sentByA = syncSending(a, name);
		await addFromField(a, name);
		const aUrl = a.url();
		await sentByA;
		await addFromField(b, name);
		const bUrl = b.url();

		const sentByB = syncSending(b, name);
		await contexts[1].setOffline(false);
		await b.evaluate(() => window.dispatchEvent(new Event('online')));
		await sentByB;

		for (const page of [a, b]) {
			await page.goto(bUrl);
			await expect(title(page, `${name} (2)`)).toBeVisible();
			await page.goto(aUrl);
			await expect(title(page, name)).toBeVisible();
		}

		await a.goto('/exercises');
		await searchFor(a, `${name} (2)`);
		await expect(searchView(a).getByRole('link', { name: `${name} (2)` })).toBeVisible();
		await expect(addFromSearch(a)).toHaveCount(0);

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

		await b.goto(bUrl);
		await expect(title(b, renamed)).toBeVisible();
		await b.goto(aUrl);
		await expect(title(b, name)).toBeVisible();
	} finally {
		await Promise.all(contexts.map((context) => context.close()));
	}
});
