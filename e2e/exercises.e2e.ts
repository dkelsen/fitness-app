import { expect, test, type Page } from '@playwright/test';
import { addFromSearch, searchFor } from './search.js';

const sheet = (page: Page) => page.getByRole('dialog', { name: 'New Exercise' });
const muscles = (page: Page) => page.getByRole('dialog', { name: /muscles?$/ });

async function openExercises(page: Page) {
	await page.goto('/exercises');
	await expect(page.getByRole('heading', { level: 1, name: 'Exercises' })).toBeAttached();
	await expect(page.getByText(/^\d+ Exercises?$/)).toBeVisible();
}

async function startAdding(page: Page, name: string, primary = 'Side delts') {
	await searchFor(page, name);
	await addFromSearch(page, name).click();
	await expect(sheet(page)).toBeVisible();
	await expect(sheet(page).getByRole('textbox', { name: 'Name' })).toHaveValue(name);
	await sheet(page)
		.getByRole('button', { name: /^Primary muscle/ })
		.click();
	await muscles(page).getByRole('radio', { name: primary, exact: true }).click();
	await expect(muscles(page)).toBeHidden();
}

const uniqueName = (base: string) => `${base} ${crypto.randomUUID().slice(0, 6)}`;

test('adds an Exercise from search and opens its page', async ({ page }) => {
	const name = uniqueName('Cable Lateral Raise');
	await openExercises(page);

	await startAdding(page, name);
	await sheet(page)
		.getByRole('button', { name: /^Secondary muscle/ })
		.click();
	await muscles(page).getByRole('checkbox', { name: 'Traps', exact: true }).click();
	await expect(muscles(page).getByRole('button', { name: 'Done' })).toHaveCount(0);
	await page.goBack();
	await expect(muscles(page)).toBeHidden();
	await sheet(page).getByRole('button', { name: 'Save' }).click();

	await expect(sheet(page)).toBeHidden();
	await expect(page).toHaveURL(/\/exercises\/[0-9a-f-]{36}$/);
	const main = page.getByRole('main');
	await expect(main.getByRole('heading', { level: 1, name })).toBeVisible();
	await expect(main.getByText('Shoulders', { exact: true })).toBeVisible();
	await expect(main.getByText('Side delts', { exact: true })).toBeVisible();
	await expect(main.getByText('Traps', { exact: true })).toBeVisible();
	await expect(main.getByText('Weight × reps', { exact: true })).toBeVisible();

	await page.goBack();
	await expect(page).toHaveURL(/\/exercises$/);
	await expect(sheet(page)).toBeHidden();
});

test('All Exercises lists a new Timed Exercise under its first letter with its Muscle and no TIMED tag', async ({
	page
}) => {
	const name = uniqueName('Plank Hold');
	await openExercises(page);
	await startAdding(page, name, 'Abs');
	await sheet(page).getByRole('button', { name: 'Seconds held' }).click();
	await sheet(page).getByRole('button', { name: 'Save' }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
	await expect(page.getByText('Core', { exact: true })).toBeVisible();
	await expect(page.getByText('Seconds held', { exact: true })).toBeVisible();
	await expect(page.getByText(/timed/i)).toHaveCount(0);

	await page.goBack();
	await page.getByRole('link', { name: /^All Exercises/ }).click();

	await expect(page.getByRole('heading', { level: 1, name: 'All Exercises' })).toBeVisible();
	const row = page.getByRole('region', { name: 'P' }).getByRole('link', { name });
	await expect(row).not.toContainText(/timed/i);
	await expect(row).toContainText('Abs');
	await row.click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
});

test('the add dialog needs a primary Muscle: Save stays enabled and says what is missing', async ({
	page
}) => {
	const name = uniqueName('Belt Squat');
	await openExercises(page);
	await searchFor(page, name);
	await addFromSearch(page, name).click();

	const add = sheet(page).getByRole('button', { name: 'Save' });
	await expect(sheet(page).getByText('Pick one ›')).toBeVisible();
	await expect(add).toBeEnabled();
	await add.click();
	await expect(sheet(page).getByRole('alert')).toHaveText('Pick a primary Muscle.');
	await expect(sheet(page)).toBeVisible();

	await sheet(page)
		.getByRole('button', { name: /^Primary muscle/ })
		.click();
	await muscles(page).getByRole('radio', { name: 'Quads', exact: true }).click();
	await expect(sheet(page).getByRole('alert')).toHaveCount(0);
	await sheet(page)
		.getByRole('button', { name: /^Secondary muscle/ })
		.click();
	await expect(muscles(page).getByRole('checkbox', { name: 'Quads', exact: true })).toBeDisabled();
});

test('Save with an empty name shows every error at once, by its field', async ({ page }) => {
	await openExercises(page);
	await searchFor(page, uniqueName('Empty'));
	await addFromSearch(page).click();
	await sheet(page).getByRole('textbox', { name: 'Name' }).fill('');

	await sheet(page).getByRole('button', { name: 'Save' }).click();

	await expect(sheet(page).getByRole('alert')).toHaveText([
		'Name the Exercise.',
		'Pick a primary Muscle.'
	]);
	await expect(sheet(page).getByRole('textbox', { name: 'Name' })).toBeFocused();
});

test('a name another Exercise has blocks the add sheet, ignoring case and spaces', async ({
	page
}) => {
	const name = uniqueName('Pec Deck');
	await openExercises(page);
	await startAdding(page, name, 'Chest');
	await sheet(page).getByRole('button', { name: 'Save' }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
	await page.goBack();

	await searchFor(page, name.toUpperCase());
	await expect(page.getByText('1 found', { exact: true })).toBeVisible();
	await expect(addFromSearch(page)).toHaveCount(0);

	await startAdding(page, `${name} Fly`, 'Chest');
	await sheet(page)
		.getByRole('textbox', { name: 'Name' })
		.fill(`  ${name.toLowerCase().replace(' ', '   ')} `);
	await expect(
		sheet(page).getByText('Another Exercise already has this name. Names must be unique.')
	).toBeVisible();
	await sheet(page).getByRole('button', { name: 'Save' }).click();
	await expect(sheet(page)).toBeVisible();
});

test('a Muscle Group page lists an added Exercise under its primary Muscle', async ({ page }) => {
	const name = uniqueName('Cable Y Raise');
	await openExercises(page);
	const main = page.getByRole('main');
	for (const group of ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core']) {
		await expect(main.getByRole('link', { name: new RegExp(`^${group} \\d+$`) })).toBeVisible();
	}
	await expect(main.getByRole('link', { name: /^Added by you/ })).toHaveCount(0);

	await startAdding(page, name, 'Side delts');
	await sheet(page).getByRole('button', { name: 'Save' }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
	await page.goBack();

	await main.getByRole('link', { name: /^Shoulders \d+$/ }).click();
	await expect(page).toHaveURL(/\/exercises\/shoulders$/);
	await expect(page.getByRole('heading', { level: 1, name: 'Shoulders' })).toBeVisible();
	await expect(page.getByText('Muscle Group', { exact: true })).toBeVisible();
	const sideDelts = page.getByRole('region', { name: 'Side delts' });
	await expect(sideDelts.getByText(/^Side delts · \d+$/)).toBeVisible();
	const row = sideDelts.getByRole('link', { name });
	await expect(row).not.toContainText('Side delts');
	await row.click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();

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
	await sheet(page).getByRole('button', { name: 'Save' }).click();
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
	await sheet(page).getByRole('button', { name: 'Save' }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
	await page.goBack();

	await searchFor(page, `db inclnie ${tag}`);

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
	await sheet(page).getByRole('button', { name: 'Save' }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
	await page.goBack();

	await searchFor(page, name.slice(0, -2));
	await addFromSearch(page).click();
	const already = sheet(page).getByRole('region', { name: 'Already have it?' });
	await expect(already.getByRole('button', { name: new RegExp(`^${name}`) })).toBeVisible();
	await already.getByRole('button', { name: new RegExp(`^${name}`) }).click();
	await expect(sheet(page)).toBeHidden();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
	await page.goBack();

	await startAdding(page, name.slice(0, -2), 'Chest');
	await expect(already.getByRole('button', { name: new RegExp(`^${name}`) })).toBeVisible();
	await sheet(page).getByRole('textbox', { name: 'Name' }).fill(longer);
	await expect(already.getByRole('button', { name: new RegExp(`^${name}`) })).toBeHidden();
	await sheet(page).getByRole('textbox', { name: 'Name' }).fill(name.slice(0, -2));
	await expect(already.getByRole('button', { name: new RegExp(`^${name}`) })).toBeVisible();
	await sheet(page).getByRole('button', { name: 'Save' }).click();
	await expect(page.getByRole('heading', { level: 1, name: name.slice(0, -2) })).toBeVisible();
});

test('the Exercises page counts a new Exercise when the navigation bar goes back to it', async ({
	page
}) => {
	const exercisesTab = () =>
		page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Exercises' });
	const count = page.getByText(/^\d+ Exercises?$/);
	await openExercises(page);
	const header = await count.textContent();
	const shown = Number.parseInt(header ?? '', 10);
	expect(shown).toBeGreaterThan(0);

	await expect(exercisesTab()).toHaveAttribute('aria-current', 'page');
	await expect(count).toHaveText(`${shown} Exercises`);

	await startAdding(page, uniqueName('Nav Count Row'));
	await sheet(page).getByRole('button', { name: 'Save' }).click();
	await expect(sheet(page)).toBeHidden();
	await exercisesTab().click();
	await expect(count).toHaveText(`${shown + 1} Exercises`);
});
