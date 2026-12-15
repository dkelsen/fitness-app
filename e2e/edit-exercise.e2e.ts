// Editing an Exercise from its page, and edits made on two Devices (two browser contexts),
// one of them offline. All tests share one database, and the other browser runs at the
// same time, so each test uses names that only it writes.
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { OWNER_EMAIL, signIn } from './fake-google/browser.js';

const field = (page: Page) => page.getByRole('searchbox', { name: 'Search or add' });
const addSheet = (page: Page) => page.getByRole('dialog', { name: 'New Exercise' });
const editSheet = (page: Page) => page.getByRole('dialog', { name: 'Edit Exercise' });
const title = (page: Page, name: string) =>
	page.getByRole('main').getByRole('heading', { level: 1, name, exact: true });

const uniqueName = (base: string) => `${base} ${crypto.randomUUID().slice(0, 6)}`;

/** Adds an Exercise from the Exercises page and lands on its page. */
async function addExercise(page: Page, name: string, primary: string) {
	await page.goto('/exercises');
	await field(page).fill(name);
	await page.getByRole('button', { name: `+ Add “${name}” as a new Exercise` }).click();
	await addSheet(page)
		.getByRole('button', { name: /^Primary muscle/ })
		.click();
	await addSheet(page).getByRole('button', { name: primary, exact: true }).click();
	await addSheet(page).getByRole('button', { name: 'Add Exercise' }).click();
	await expect(title(page, name)).toBeVisible();
}

async function openEdit(page: Page) {
	await page.getByRole('main').getByRole('button', { name: 'Edit' }).click();
	await expect(editSheet(page)).toBeVisible();
}

/** Picks secondary Muscles in the open edit sheet, as taps on each. */
async function tapSecondary(page: Page, ...muscles: string[]) {
	await editSheet(page)
		.getByRole('button', { name: /^Secondary muscle/ })
		.click();
	for (const muscle of muscles) {
		await editSheet(page).getByRole('button', { name: muscle, exact: true }).click();
	}
	await editSheet(page).getByRole('button', { name: 'Done' }).click();
}

test('edits the name, Muscles and Logged as of an Exercise', async ({ page }) => {
	const name = uniqueName('Hip Thrust');
	const renamed = uniqueName('Barbell Hip Thrust');
	await addExercise(page, name, 'Glutes');

	await openEdit(page);
	const sheet = editSheet(page);
	await expect(sheet.getByRole('textbox', { name: 'Name' })).toHaveValue(name);
	await expect(sheet.getByRole('button', { name: /^Primary muscle/ })).toContainText('Glutes');
	await sheet.getByRole('textbox', { name: 'Name' }).fill(renamed);
	await sheet.getByRole('button', { name: /^Primary muscle/ }).click();
	await sheet.getByRole('button', { name: 'Hamstrings', exact: true }).click();
	await tapSecondary(page, 'Glutes', 'Adductors');
	await sheet.getByRole('button', { name: 'Seconds held' }).click();
	await sheet.getByRole('button', { name: 'Save' }).click();

	await expect(editSheet(page)).toBeHidden();
	const main = page.getByRole('main');
	await expect(title(page, renamed)).toBeVisible();
	await expect(main.getByText('Legs · timed', { exact: true })).toBeVisible();
	await expect(main.getByText('Hamstrings', { exact: true })).toBeVisible();
	await expect(main.getByText('Glutes · Adductors', { exact: true })).toBeVisible();
	await expect(main.getByText('Seconds held', { exact: true })).toBeVisible();

	// Back from the Exercise page goes to the Exercises page, not to the closed sheet.
	await page.goBack();
	await expect(page).toHaveURL(/\/exercises$/);
});

test('the edit sheet blocks a name another Exercise has, but not its own in another case', async ({
	page
}) => {
	const other = uniqueName('Pec Deck');
	const name = uniqueName('Cable Fly');
	await addExercise(page, other, 'Chest');
	await addExercise(page, name, 'Chest');

	await openEdit(page);
	const sheet = editSheet(page);
	const save = sheet.getByRole('button', { name: 'Save' });
	const clash = sheet.getByText('Another Exercise already has this name. Names must be unique.');

	await sheet.getByRole('textbox', { name: 'Name' }).fill(` ${other.toLowerCase()}  `);
	await expect(clash).toBeVisible();
	await expect(save).toBeDisabled();

	await sheet.getByRole('textbox', { name: 'Name' }).fill(name.toUpperCase());
	await expect(clash).toBeHidden();
	await save.click();
	await expect(title(page, name.toUpperCase())).toBeVisible();
});

/** The next sync of `page` that the server accepts and that sends `text`. */
const syncSending = (page: Page, text: string) =>
	page.waitForResponse(
		(response) =>
			new URL(response.url()).pathname === '/api/sync' &&
			response.status() === 200 &&
			!!response.request().postData()?.includes(text)
	);

test('two Devices show the same Exercise after one was offline and both edited it', async ({
	browser
}) => {
	const name = uniqueName('Hip Thrust');
	const renamedOnA = uniqueName('Hip Thrust A');
	const renamedOnB = uniqueName('Hip Thrust B');
	const contexts: BrowserContext[] = [await browser.newContext(), await browser.newContext()];
	try {
		const [a, b] = await Promise.all(contexts.map((context) => context.newPage()));
		for (const page of [a, b]) {
			await signIn(page);
			await expect(page.getByText(OWNER_EMAIL, { exact: true })).toBeVisible();
		}

		// A adds the Exercise; B opens its page after A has sent it.
		let sent = syncSending(a, name);
		await addExercise(a, name, 'Glutes');
		await sent;
		await b.goto(a.url());
		await expect(title(b, name)).toBeVisible();

		// B goes offline. Its page stays open. (Firefox: routes bypass the service worker.)
		await contexts[1].unrouteAll();
		await contexts[1].setOffline(true);

		// A renames it and makes it timed. Then B, offline, renames it and adds a Muscle.
		sent = syncSending(a, renamedOnA);
		await openEdit(a);
		await editSheet(a).getByRole('textbox', { name: 'Name' }).fill(renamedOnA);
		await editSheet(a).getByRole('button', { name: 'Seconds held' }).click();
		await editSheet(a).getByRole('button', { name: 'Save' }).click();
		await expect(title(a, renamedOnA)).toBeVisible();
		await sent;

		await openEdit(b);
		await editSheet(b).getByRole('textbox', { name: 'Name' }).fill(renamedOnB);
		await tapSecondary(b, 'Hamstrings');
		await editSheet(b).getByRole('button', { name: 'Save' }).click();
		await expect(title(b, renamedOnB)).toBeVisible();

		// B comes back: it sends its changes and gets A's.
		sent = syncSending(b, renamedOnB);
		await contexts[1].setOffline(false);
		await b.evaluate(() => window.dispatchEvent(new Event('online')));
		await sent;
		await a.reload();

		// The later name (B's) wins on both, and the edits of other fields both arrive.
		for (const page of [a, b]) {
			const main = page.getByRole('main');
			await expect(title(page, renamedOnB)).toBeVisible();
			await expect(main.getByText('Legs · timed', { exact: true })).toBeVisible();
			await expect(main.getByText('Seconds held', { exact: true })).toBeVisible();
			await expect(main.getByText('Hamstrings', { exact: true })).toBeVisible();
		}
	} finally {
		await Promise.all(contexts.map((context) => context.close()));
	}
});
