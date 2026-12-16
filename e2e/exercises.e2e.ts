// The Exercises page: add an Exercise from the "Search or add…" field, the add sheet's
// checks, the All Exercises list and the Exercise page. Signed out, so each test has only
// the Exercises of its own browser context; names are unique per test anyway.
import { expect, test, type Page } from '@playwright/test';

const field = (page: Page) => page.getByRole('searchbox', { name: 'Search or add' });
const sheet = (page: Page) => page.getByRole('dialog', { name: 'New Exercise' });

async function openExercises(page: Page) {
	await page.goto('/exercises');
	await expect(page.getByRole('heading', { level: 1, name: 'Exercises' })).toBeAttached();
	await expect(page.getByText(/^\d+ Exercises?$/)).toBeVisible();
}

/** Types `name` in the field, taps the add row and picks `primary` in the sheet. */
async function startAdding(page: Page, name: string, primary = 'Side delts') {
	await field(page).fill(name);
	await page.getByRole('button', { name: `+ Add “${name}” as a new Exercise` }).click();
	await expect(sheet(page)).toBeVisible();
	await expect(sheet(page).getByRole('textbox', { name: 'Name' })).toHaveValue(name);
	await sheet(page)
		.getByRole('button', { name: /^Primary muscle/ })
		.click();
	await sheet(page).getByRole('button', { name: primary, exact: true }).click();
}

const uniqueName = (base: string) => `${base} ${crypto.randomUUID().slice(0, 6)}`;

test('adds an Exercise from the bottom field and opens its page', async ({ page }) => {
	const name = uniqueName('Cable Lateral Raise');
	await openExercises(page);

	await startAdding(page, name);
	await sheet(page)
		.getByRole('button', { name: /^Secondary muscle/ })
		.click();
	await sheet(page).getByRole('button', { name: 'Traps', exact: true }).click();
	await sheet(page).getByRole('button', { name: 'Done' }).click();
	await sheet(page).getByRole('button', { name: 'Add Exercise' }).click();

	await expect(sheet(page)).toBeHidden();
	await expect(page).toHaveURL(/\/exercises\/[0-9a-f-]{36}$/);
	const main = page.getByRole('main');
	await expect(main.getByRole('heading', { level: 1, name })).toBeVisible();
	await expect(main.getByText('Shoulders', { exact: true })).toBeVisible();
	await expect(main.getByText('Side delts', { exact: true })).toBeVisible();
	await expect(main.getByText('Traps', { exact: true })).toBeVisible();
	await expect(main.getByText('Weight × reps', { exact: true })).toBeVisible();

	// Back leaves the Exercise page for the Exercises page, not the sheet.
	await page.goBack();
	await expect(page).toHaveURL(/\/exercises$/);
	await expect(sheet(page)).toBeHidden();
});

test('All Exercises lists a new Timed Exercise under its first letter with its Muscle and TIMED', async ({
	page
}) => {
	const name = uniqueName('Plank Hold');
	await openExercises(page);
	await startAdding(page, name, 'Abs');
	await sheet(page).getByRole('button', { name: 'Seconds held' }).click();
	await sheet(page).getByRole('button', { name: 'Add Exercise' }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
	await expect(page.getByText('Core · timed', { exact: true })).toBeVisible();
	await expect(page.getByText('Seconds held', { exact: true })).toBeVisible();

	await page.goBack();
	await page.getByRole('link', { name: /^All Exercises/ }).click();

	await expect(page.getByRole('heading', { level: 1, name: 'All Exercises' })).toBeVisible();
	const row = page.getByRole('region', { name: 'P' }).getByRole('link', { name });
	await expect(row).toContainText('TIMED');
	await expect(row).toContainText('Abs');
	await row.click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
});

test('the add sheet needs a primary Muscle before it saves', async ({ page }) => {
	const name = uniqueName('Belt Squat');
	await openExercises(page);
	await field(page).fill(name);
	await page.getByRole('button', { name: `+ Add “${name}” as a new Exercise` }).click();

	const add = sheet(page).getByRole('button', { name: 'Add Exercise' });
	await expect(sheet(page).getByText('Pick one ›')).toBeVisible();
	await expect(add).toBeDisabled();

	await sheet(page)
		.getByRole('button', { name: /^Primary muscle/ })
		.click();
	await sheet(page).getByRole('button', { name: 'Quads', exact: true }).click();
	await expect(add).toBeEnabled();
	// The primary Muscle can't also be secondary.
	await sheet(page)
		.getByRole('button', { name: /^Secondary muscle/ })
		.click();
	await expect(sheet(page).getByRole('button', { name: 'Quads', exact: true })).toBeDisabled();
});

test('a name another Exercise has blocks the add sheet, ignoring case and spaces', async ({
	page
}) => {
	const name = uniqueName('Pec Deck');
	await openExercises(page);
	await startAdding(page, name, 'Chest');
	await sheet(page).getByRole('button', { name: 'Add Exercise' }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
	await page.goBack();

	// The same name offers no add row.
	await field(page).fill(name.toUpperCase());
	await expect(page.getByText('1 found', { exact: true })).toBeVisible();
	await expect(page.getByRole('button', { name: /as a new Exercise$/ })).toHaveCount(0);

	// A longer name offers it; renaming it in the sheet to the same name blocks saving.
	await startAdding(page, `${name} Fly`, 'Chest');
	await sheet(page)
		.getByRole('textbox', { name: 'Name' })
		.fill(`  ${name.toLowerCase().replace(' ', '   ')} `);
	await expect(
		sheet(page).getByText('Another Exercise already has this name. Names must be unique.')
	).toBeVisible();
	await expect(sheet(page).getByRole('button', { name: 'Add Exercise' })).toBeDisabled();
});

test('a Muscle Group page lists an added Exercise under its primary Muscle', async ({ page }) => {
	const name = uniqueName('Cable Y Raise');
	await openExercises(page);
	const main = page.getByRole('main');
	for (const group of ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core']) {
		await expect(main.getByRole('link', { name: new RegExp(`^${group} \\d+$`) })).toBeVisible();
	}
	// A fresh Device has added nothing yet.
	await expect(main.getByRole('link', { name: /^Added by you/ })).toHaveCount(0);

	await startAdding(page, name, 'Side delts');
	await sheet(page).getByRole('button', { name: 'Add Exercise' }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
	await page.goBack();

	await main.getByRole('link', { name: /^Shoulders \d+$/ }).click();
	await expect(page).toHaveURL(/\/exercises\/shoulders$/);
	await expect(page.getByRole('heading', { level: 1, name: 'Shoulders' })).toBeVisible();
	await expect(page.getByText('Muscle Group', { exact: true })).toBeVisible();
	const sideDelts = page.getByRole('region', { name: 'Side delts' });
	await expect(sideDelts.getByText(/^Side delts · \d+$/)).toBeVisible();
	const row = sideDelts.getByRole('link', { name });
	// The heading names the Muscle, so the row doesn't.
	await expect(row).not.toContainText('Side delts');
	await row.click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();

	// Back to the Muscle Group page, then to the index.
	await page.goBack();
	await expect(page.getByRole('heading', { level: 1, name: 'Shoulders' })).toBeVisible();
	await page.goBack();
	await expect(page).toHaveURL(/\/exercises$/);
});

test('Added by you shows on the index once an Exercise is added, and lists it by first letter', async ({
	page
}) => {
	const name = uniqueName('Kneeling Cable Crunch');
	await openExercises(page);
	await startAdding(page, name, 'Abs');
	await sheet(page).getByRole('button', { name: 'Add Exercise' }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
	await page.goBack();

	await page.getByRole('link', { name: /^Added by you \d+$/ }).click();
	await expect(page).toHaveURL(/\/exercises\/added$/);
	await expect(page.getByRole('heading', { level: 1, name: 'Added by you' })).toBeVisible();
	const row = page.getByRole('region', { name: 'K' }).getByRole('link', { name });
	await expect(row).toContainText('Abs');
});

test('search finds an Exercise from an abbreviation and a typo', async ({ page }) => {
	const tag = crypto.randomUUID().slice(0, 6);
	const name = `Dumbbell Incline Bench Press ${tag}`;
	await openExercises(page);
	await startAdding(page, name, 'Upper chest');
	await sheet(page).getByRole('button', { name: 'Add Exercise' }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
	await page.goBack();

	await field(page).fill(`db inclnie ${tag}`);

	await expect(page.getByText('1 found', { exact: true })).toBeVisible();
	await page.getByRole('link', { name }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
});

test('"Already have it?" shows close matches while adding, and saving still works', async ({
	page
}) => {
	const name = uniqueName('Pec Deck');
	const longer = `${name} Fly`;
	await openExercises(page);
	await startAdding(page, name, 'Chest');
	await sheet(page).getByRole('button', { name: 'Add Exercise' }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
	await page.goBack();

	// A close match opens its page.
	await field(page).fill(name.slice(0, -2));
	await page.getByRole('button', { name: /as a new Exercise$/ }).click();
	const already = sheet(page).getByRole('region', { name: 'Already have it?' });
	await expect(already.getByRole('button', { name: new RegExp(`^${name}`) })).toBeVisible();
	await already.getByRole('button', { name: new RegExp(`^${name}`) }).click();
	await expect(sheet(page)).toBeHidden();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
	await page.goBack();

	// It only warns: a longer name with the same words still saves.
	await startAdding(page, name.slice(0, -2), 'Chest');
	await expect(already.getByRole('button', { name: new RegExp(`^${name}`) })).toBeVisible();
	await sheet(page).getByRole('textbox', { name: 'Name' }).fill(longer);
	await expect(already.getByRole('button', { name: new RegExp(`^${name}`) })).toBeHidden();
	await sheet(page).getByRole('textbox', { name: 'Name' }).fill(name.slice(0, -2));
	await expect(already.getByRole('button', { name: new RegExp(`^${name}`) })).toBeVisible();
	await sheet(page).getByRole('button', { name: 'Add Exercise' }).click();
	await expect(page.getByRole('heading', { level: 1, name: name.slice(0, -2) })).toBeVisible();
});

test('the menu shows how many Exercises the Exercises page lists, and counts a new one', async ({
	page
}) => {
	const menuRow = () =>
		page.getByRole('dialog', { name: 'Menu' }).getByRole('button', { name: /^Exercises/ });
	await openExercises(page);
	const header = await page.getByText(/^\d+ Exercises?$/).textContent();
	const shown = Number.parseInt(header ?? '', 10);
	expect(shown).toBeGreaterThan(0);

	await page.getByRole('button', { name: /^Menu/ }).click();
	await expect(menuRow()).toHaveText(`Exercises${shown}`);
	await page.goBack();

	await startAdding(page, uniqueName('Menu Count Row'));
	await sheet(page).getByRole('button', { name: 'Add Exercise' }).click();
	await expect(sheet(page)).toBeHidden();
	await page.getByRole('button', { name: /^Menu/ }).click();
	await expect(menuRow()).toHaveText(`Exercises${shown + 1}`);
});
