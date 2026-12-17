// Material 3 behaviour found missing in a check of every page (#67): the keyboard in the
// ⋮ menu, the full-screen dialog and the sheet; the empty Archived and Added by you lists;
// 48px targets on the Exercises page; and the search hint that names what it searches.
// Signed out, so each test has only its own Exercises.
import { expect, test, type Page } from '@playwright/test';

const field = (page: Page) => page.getByRole('searchbox', { name: 'Search or add' });
const focusedName = (page: Page) =>
	page.evaluate(() => {
		const at = document.activeElement as HTMLElement | null;
		return at?.getAttribute('aria-label') ?? at?.textContent?.trim() ?? '';
	});
const focusIsIn = (page: Page, selector: string) =>
	page.evaluate((selector) => !!document.activeElement?.closest(selector), selector);

/** Adds an Exercise and stays on its page. */
async function addExercise(page: Page, name: string) {
	const dialog = page.getByRole('dialog', { name: 'New Exercise' });
	await page.goto('/exercises');
	await field(page).fill(name);
	await page.getByRole('button', { name: `+ Add “${name}” as a new Exercise` }).click();
	await dialog.getByRole('button', { name: /^Primary muscle/ }).click();
	await page
		.getByRole('dialog', { name: 'Primary muscle' })
		.getByRole('button', { name: 'Quads', exact: true })
		.click();
	await dialog.getByRole('button', { name: 'Save' }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
}

test('the ⋮ menu closes on Tab, and focus comes back to ⋮ when a tap outside closes it', async ({
	page
}) => {
	await page.goto('/exercises/all');
	const more = page.getByRole('button', { name: /^More actions for/ }).first();
	await more.click();
	await expect(page.getByRole('menu')).toBeVisible();
	await page.keyboard.press('Tab');
	await expect(page.getByRole('menu')).toHaveCount(0);

	await more.click();
	await expect(page.getByRole('menu')).toBeVisible();
	await page.mouse.click(20, 300);
	await expect(page.getByRole('menu')).toHaveCount(0);
	await expect(more).toBeFocused();
});

test('the full-screen dialog takes focus, keeps Tab inside, closes on Esc and gives focus back', async ({
	page
}) => {
	await addExercise(page, 'Audit Squat');
	const edit = page.getByRole('button', { name: 'Edit' });
	await edit.click();
	const dialog = page.getByRole('dialog', { name: 'Edit Exercise' });
	await expect(dialog).toBeVisible();
	expect(await focusIsIn(page, '[role=dialog]')).toBe(true);
	for (let i = 0; i < 15; i++) await page.keyboard.press('Tab');
	expect(await focusIsIn(page, '[role=dialog]')).toBe(true);
	await page.keyboard.press('Shift+Tab');
	expect(await focusIsIn(page, '[role=dialog]')).toBe(true);
	await page.keyboard.press('Escape');
	await expect(dialog).toHaveCount(0);
	await expect(edit).toBeFocused();
});

test('Esc on a full-screen dialog with changes asks "Discard changes?"', async ({ page }) => {
	await addExercise(page, 'Audit Lunge');
	await page.getByRole('button', { name: 'Edit' }).click();
	await page.getByLabel(/^Name/).fill('Audit Lunge 2');
	await page.keyboard.press('Escape');
	await expect(page.getByRole('alertdialog', { name: 'Discard changes?' })).toBeVisible();
});

test('a sheet keeps Tab inside and closes on Esc', async ({ page }) => {
	await addExercise(page, 'Audit Press');
	await page.getByRole('button', { name: 'Edit' }).click();
	await page.getByRole('button', { name: /^Secondary muscle/ }).click();
	const sheet = page.getByRole('dialog', { name: 'Secondary muscles' });
	await expect(sheet).toBeVisible();
	for (let i = 0; i < 60; i++) await page.keyboard.press('Tab');
	expect(await focusIsIn(page, '.sheet')).toBe(true);
	await page.keyboard.press('Escape');
	await expect(sheet).toHaveCount(0);
	await expect(page.getByRole('dialog', { name: 'Edit Exercise' })).toBeVisible();
	expect(await focusedName(page)).toMatch(/^Secondary muscle/);
});

test('Archived and Added by you show an empty card when they list nothing', async ({ page }) => {
	await page.goto('/exercises/archived');
	await expect(page.getByText('No Archived Exercises')).toBeVisible();
	await page.goto('/exercises/added');
	await expect(page.getByText('No Exercises added by you')).toBeVisible();
});

test('the links on the Exercises page are 48px tall, and the search hint names Exercises', async ({
	page
}) => {
	await page.goto('/exercises');
	const all = page.getByRole('link', { name: /^All Exercises/ });
	expect((await all.boundingBox())!.height).toBeGreaterThanOrEqual(48);
	await expect(field(page)).toHaveAttribute('placeholder', 'Search or add Exercises…');
	await page.goto('/exercises/archived');
	await expect(page.getByRole('searchbox', { name: 'Search Exercises' })).toBeVisible();
});

test('a row whose name wraps keeps its Muscle and ⋮ centred on the row', async ({ page }) => {
	const name = 'Barbell Close-Grip Bench Press Wrap';
	await addExercise(page, name);
	await page.goto('/exercises/added');
	const row = page.locator('.exrow', { has: page.getByRole('link', { name: /^Barbell Close/ }) });
	const more = row.getByRole('button', { name: /^More actions/ });
	await expect(more).toBeVisible();
	const link = (await row.getByRole('link').boundingBox())!;
	const side = (await row.locator('.side').boundingBox())!;
	const menu = (await more.boundingBox())!;
	// The name wraps to two lines.
	expect((await row.locator('.name').boundingBox())!.height).toBeGreaterThan(30);
	const middle = (box: { y: number; height: number }) => box.y + box.height / 2;
	expect(Math.abs(middle(side) - middle(link))).toBeLessThanOrEqual(2);
	expect(Math.abs(middle(side) - middle(menu))).toBeLessThanOrEqual(2);
});
