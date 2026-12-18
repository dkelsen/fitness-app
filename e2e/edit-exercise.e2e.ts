// Editing an Exercise from its page, and edits made on two Devices (two browser contexts),
// one of them offline. All tests share one database, and the other browser runs at the
// same time, so each test uses names that only it writes.
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { OWNER_EMAIL, signIn } from './fake-google/browser.js';
import { addFromSearch, searchFor } from './search.js';

const addSheet = (page: Page) => page.getByRole('dialog', { name: 'New Exercise' });
const editSheet = (page: Page) => page.getByRole('dialog', { name: 'Edit Exercise' });
/** The sheet of Muscles that opens on top of the dialog. */
const muscleSheet = (page: Page) => page.getByRole('dialog', { name: /muscles?$/ });
const discard = (page: Page) => page.getByRole('alertdialog', { name: 'Discard changes?' });
const title = (page: Page, name: string) =>
	page.getByRole('main').getByRole('heading', { level: 1, name, exact: true });

const uniqueName = (base: string) => `${base} ${crypto.randomUUID().slice(0, 6)}`;

/** Adds an Exercise from the Exercises page and lands on its page. */
async function addExercise(page: Page, name: string, primary: string) {
	await page.goto('/exercises');
	await searchFor(page, name);
	await addFromSearch(page, name).click();
	await addSheet(page)
		.getByRole('button', { name: /^Primary muscle/ })
		.click();
	await muscleSheet(page).getByRole('radio', { name: primary, exact: true }).click();
	await addSheet(page).getByRole('button', { name: 'Save' }).click();
	await expect(title(page, name)).toBeVisible();
}

async function openEdit(page: Page) {
	await page.getByRole('main').getByRole('button', { name: 'Edit' }).click();
	await expect(editSheet(page)).toBeVisible();
}

/** Picks secondary Muscles in the open edit dialog, as taps on each, then taps the scrim. */
async function tapSecondary(page: Page, ...muscles: string[]) {
	await editSheet(page)
		.getByRole('button', { name: /^Secondary muscle/ })
		.click();
	for (const muscle of muscles) {
		await muscleSheet(page).getByRole('checkbox', { name: muscle, exact: true }).click();
	}
	await page.mouse.click(200, 40);
	await expect(muscleSheet(page)).toBeHidden();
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
	await muscleSheet(page).getByRole('radio', { name: 'Hamstrings', exact: true }).click();
	await tapSecondary(page, 'Glutes', 'Adductors');
	await sheet.getByRole('button', { name: 'Seconds held' }).click();
	await sheet.getByRole('button', { name: 'Save' }).click();

	await expect(editSheet(page)).toBeHidden();
	const main = page.getByRole('main');
	await expect(title(page, renamed)).toBeVisible();
	await expect(main.getByText('Legs', { exact: true })).toBeVisible();
	await expect(main.getByText('Hamstrings', { exact: true })).toBeVisible();
	await expect(main.getByText('Glutes · Adductors', { exact: true })).toBeVisible();
	await expect(main.getByText('Seconds held', { exact: true })).toBeVisible();

	// Back from the Exercise page goes to the Exercises page, not to the closed sheet.
	await page.goBack();
	await expect(page).toHaveURL(/\/exercises$/);
});

test('the edit dialog blocks a name another Exercise has, but not its own in another case', async ({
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
	await expect(save).toBeEnabled();
	await save.click();
	await expect(clash).toBeVisible();
	await expect(sheet).toBeVisible();

	await sheet.getByRole('textbox', { name: 'Name' }).fill(name.toUpperCase());
	await expect(clash).toBeHidden();
	await save.click();
	await expect(title(page, name.toUpperCase())).toBeVisible();
});

test('✕ with no changes closes the edit dialog at once', async ({ page }) => {
	await addExercise(page, uniqueName('Leg Curl'), 'Hamstrings');
	await openEdit(page);

	await editSheet(page).getByRole('button', { name: 'Close', exact: true }).click();

	await expect(editSheet(page)).toBeHidden();
	await expect(discard(page)).toHaveCount(0);
});

test('✕ with changes asks "Discard changes?": Keep editing keeps them, Discard drops them', async ({
	page
}) => {
	const name = uniqueName('Leg Press');
	await addExercise(page, name, 'Quads');
	await openEdit(page);
	const nameField = editSheet(page).getByRole('textbox', { name: 'Name' });
	await nameField.fill(`${name} Wide`);

	await editSheet(page).getByRole('button', { name: 'Close', exact: true }).click();
	await expect(discard(page)).toBeVisible();
	await discard(page).getByRole('button', { name: 'Keep editing' }).click();
	await expect(discard(page)).toBeHidden();
	await expect(nameField).toHaveValue(`${name} Wide`);

	await editSheet(page).getByRole('button', { name: 'Close', exact: true }).click();
	await discard(page).getByRole('button', { name: 'Discard' }).click();
	await expect(editSheet(page)).toBeHidden();
	await expect(title(page, name)).toBeVisible();
});

test('Back with changes asks "Discard changes?" and keeps them; Back again keeps editing', async ({
	page
}) => {
	const name = uniqueName('Hack Squat');
	await addExercise(page, name, 'Quads');
	await openEdit(page);
	await editSheet(page).getByRole('button', { name: 'Seconds held' }).click();
	await editSheet(page).getByRole('textbox', { name: 'Name' }).fill(`${name} Slow`);

	await page.goBack();
	await expect(discard(page)).toBeVisible();
	await page.goBack();

	await expect(discard(page)).toBeHidden();
	await expect(editSheet(page).getByRole('textbox', { name: 'Name' })).toHaveValue(`${name} Slow`);
	await expect(editSheet(page).getByRole('button', { name: 'Seconds held' })).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	// Discard after Back leaves the Exercise as it was, and the page stays.
	await page.goBack();
	await discard(page).getByRole('button', { name: 'Discard' }).click();
	await expect(editSheet(page)).toBeHidden();
	await expect(title(page, name)).toBeVisible();
	await page.goBack();
	await expect(page).toHaveURL(/\/exercises$/);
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
			await expect(main.getByText('Legs', { exact: true })).toBeVisible();
			await expect(main.getByText('Seconds held', { exact: true })).toBeVisible();
			await expect(main.getByText('Hamstrings', { exact: true })).toBeVisible();
		}
	} finally {
		await Promise.all(contexts.map((context) => context.close()));
	}
});

/** The text colour of the label of a radio or checkbox in the Muscle sheet. */
const labelColour = (control: ReturnType<Page['getByRole']>) =>
	control.locator('xpath=..').evaluate((label) => getComputedStyle(label).color);

test('a chosen Muscle keeps the text colour; only its control shows the choice', async ({
	page
}) => {
	await page.goto('/exercises');
	await searchFor(page, uniqueName('Muscle Colour'));
	await addFromSearch(page).click();
	const primary = addSheet(page).getByRole('button', { name: /^Primary muscle/ });
	await primary.click();
	await muscleSheet(page).getByRole('radio', { name: 'Lats', exact: true }).click();
	await expect(muscleSheet(page)).toBeHidden();
	await primary.click();
	const chosen = muscleSheet(page).getByRole('radio', { name: 'Lats', exact: true });
	await expect(chosen).toBeChecked();
	const other = muscleSheet(page).getByRole('radio', { name: 'Chest', exact: true });
	expect(await labelColour(chosen)).toBe(await labelColour(other));
	await page.keyboard.press('Escape');
	await expect(muscleSheet(page)).toBeHidden();

	await addSheet(page)
		.getByRole('button', { name: /^Secondary muscle/ })
		.click();
	const ticked = muscleSheet(page).getByRole('checkbox', { name: 'Traps', exact: true });
	await ticked.click();
	await expect(ticked).toBeChecked();
	const unticked = muscleSheet(page).getByRole('checkbox', { name: 'Chest', exact: true });
	expect(await labelColour(ticked)).toBe(await labelColour(unticked));
});
