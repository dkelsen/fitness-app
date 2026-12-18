// Deleting an Exercise from the Delete icon in its page's top app bar (no ⋮ there: the bar
// has room for Edit and Delete). Nothing refers to an Exercise yet, so every Exercise page
// offers Delete. Delete happens at once, with Undo in a snackbar. Signed out,
// so each test has only the Exercises of its own browser context.
import { expect, test, type Page } from '@playwright/test';
import { addFab, addFromSearch, closeSearch, searchFor } from './search.js';

const more = (page: Page) => page.getByRole('button', { name: /^More actions/ });
const del = (page: Page) =>
	page.getByRole('main').getByRole('button', { name: 'Delete', exact: true });
const menu = (page: Page) => page.getByRole('menu');
const snackbar = (page: Page) => page.getByRole('status');

/** Adds an Exercise from the Exercises page and lands on its page. */
async function addExercise(page: Page, name: string) {
	const dialog = page.getByRole('dialog', { name: 'New Exercise' });
	await page.goto('/exercises');
	await searchFor(page, name);
	await addFromSearch(page, name).click();
	await dialog.getByRole('button', { name: /^Primary muscle/ }).click();
	await page
		.getByRole('dialog', { name: 'Primary muscle' })
		.getByRole('radio', { name: 'Quads', exact: true })
		.click();
	await dialog.getByRole('button', { name: 'Save' }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
}

test('deletes an Exercise at once from the bar: it shows nowhere and its name is free', async ({
	page
}) => {
	const name = `Pendulum Squat ${crypto.randomUUID().slice(0, 6)}`;
	await addExercise(page, name);
	// Delete is an icon in the top app bar, not in a ⋮ menu. Nothing refers to it, so the bar
	// has Delete only: no Archive, not even disabled.
	await expect(more(page)).toHaveCount(0);
	await expect(page.getByRole('main').getByRole('button', { name: 'Archive' })).toHaveCount(0);

	await del(page).click();

	// No confirm: back on the Exercises page, where nothing shows it any more.
	await expect(page).toHaveURL(/\/exercises$/);
	await expect(snackbar(page)).toContainText(`${name} deleted`);
	await expect(page.getByRole('link', { name: /^Added by you/ })).toHaveCount(0);
	await expect(page.getByRole('link', { name: /^Archived/ })).toHaveCount(0);
	await searchFor(page, name);
	await expect(page.getByText(`No Exercise matches “${name}”`)).toBeVisible();
	await expect(addFromSearch(page, name)).toBeVisible();
	await closeSearch(page);
	await page.getByRole('link', { name: /^All Exercises/ }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'All Exercises' })).toBeVisible();
	await expect(page.getByRole('link', { name })).toHaveCount(0);
});

test('Undo on the snackbar brings a deleted Exercise back, and it stays after a reload', async ({
	page
}) => {
	const name = `Sissy Squat ${crypto.randomUUID().slice(0, 6)}`;
	await addExercise(page, name);
	await del(page).click();
	await expect(page).toHaveURL(/\/exercises$/);

	// The snackbar stays until the Owner acts, above the FAB, clear of the bar.
	await page.waitForTimeout(4500);
	await expect(snackbar(page)).toBeVisible();
	const bar = await page.getByRole('navigation', { name: 'Main' }).boundingBox();
	const dock = await addFab(page).boundingBox();
	const box = await snackbar(page).boundingBox();
	expect(box!.y + box!.height).toBeLessThanOrEqual(dock!.y);
	expect(box!.y + box!.height).toBeLessThanOrEqual(bar!.y);
	// The FAB does not move with the snackbar (snackbar.md rule 11).
	expect(await addFab(page).evaluate((fab) => fab.getAnimations().length)).toBe(0);
	await snackbar(page).getByRole('button', { name: 'Undo' }).click();

	await expect(snackbar(page)).toHaveCount(0);
	expect(await addFab(page).boundingBox()).toEqual(dock);
	await expect(page.getByRole('link', { name: /^Added by you/ })).toBeVisible();
	await page.reload();
	await page.getByRole('link', { name: /^Added by you/ }).click();
	await expect(page.getByRole('link', { name: new RegExp(`^${name}`) })).toBeVisible();
});

test("Back closes a row's ⋮ menu and the list stays; Esc closes it too", async ({ page }) => {
	const name = `Box Squat ${crypto.randomUUID().slice(0, 6)}`;
	await addExercise(page, name);
	// Rows in a list keep their ⋮ menu, the M3 alternative to the swipe.
	await page.goto('/exercises/added');

	await more(page).click();
	await expect(menu(page)).toBeVisible();
	await page.goBack();
	await expect(menu(page)).toBeHidden();
	await expect(page.getByRole('link', { name: new RegExp(`^${name}`) })).toBeVisible();

	await more(page).click();
	await expect(menu(page).getByRole('menuitem', { name: 'Delete' })).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(menu(page)).toBeHidden();
	await expect(more(page)).toBeFocused();
});

test('Edit is an icon in the bar at the top, before Delete, and opens the edit dialog', async ({
	page
}) => {
	const name = `Hack Squat ${crypto.randomUUID().slice(0, 6)}`;
	await addExercise(page, name);
	const edit = page.getByRole('button', { name: 'Edit', exact: true });
	const editBox = (await edit.boundingBox())!;
	const delBox = (await del(page).boundingBox())!;
	expect(editBox.width).toBeGreaterThanOrEqual(48);
	expect(delBox.width).toBeGreaterThanOrEqual(48);
	expect(Math.abs(editBox.y - delBox.y)).toBeLessThan(2);
	expect(editBox.x).toBeLessThan(delBox.x);
	const title = (await page.getByRole('heading', { level: 1, name }).boundingBox())!;
	expect(editBox.y).toBeLessThan(title.y);

	await edit.click();

	await expect(page.getByRole('dialog', { name: 'Edit Exercise' })).toBeVisible();
});
