import { expect, test, type Page } from '@playwright/test';
import { addFab, addFromSearch, closeSearch, searchFor, searchView } from './search.js';

const more = (page: Page) => page.getByRole('button', { name: /^More actions/ });
const del = (page: Page) =>
	page.getByRole('main').getByRole('button', { name: 'Delete', exact: true });
const menu = (page: Page) => page.getByRole('menu');
const snackbar = (page: Page) => page.getByRole('status');

const worstFabOverlap = (page: Page) =>
	page.evaluate(
		() =>
			new Promise<number>((resolve) => {
				let worst = -Infinity;
				const start = performance.now();
				const sample = () => {
					const message = document.querySelector('.snackbar');
					const fab = document.querySelector('button[aria-label="Add Exercise"]');
					if (message && fab) {
						const overlap =
							message.getBoundingClientRect().bottom - fab.getBoundingClientRect().top;
						worst = Math.max(worst, overlap);
					}
					if (performance.now() - start < 300) requestAnimationFrame(sample);
					else resolve(worst);
				};
				requestAnimationFrame(sample);
			})
	);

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

test('a snackbar shown in the search view moves above the FAB that appears when the search closes', async ({
	page
}) => {
	const name = `Hack Squat ${crypto.randomUUID().slice(0, 6)}`;
	await addExercise(page, name);
	await page.goto('/exercises');
	await searchFor(page, name);
	await searchView(page)
		.getByRole('button', { name: `More actions for ${name}` })
		.click();
	await menu(page).getByRole('menuitem', { name: 'Delete' }).click();
	const message = page.getByRole('status').filter({ hasText: `${name} deleted` });
	await expect(message).toBeVisible();
	await expect(addFab(page)).toHaveCount(0);
	const screen = page.viewportSize()!;
	await expect
		.poll(async () => {
			const box = (await message.boundingBox())!;
			return screen.height - (box.y + box.height);
		})
		.toBe(8);

	const overlap = worstFabOverlap(page);
	await closeSearch(page);
	expect(await overlap).toBeLessThanOrEqual(0);

	await expect(addFab(page)).toBeVisible();
	const fab = await addFab(page).elementHandle();
	expect(
		await message.evaluate(
			(box, fab) => !!(box.compareDocumentPosition(fab) & Node.DOCUMENT_POSITION_FOLLOWING),
			fab
		)
	).toBe(true);
	await expect
		.poll(async () => {
			const box = (await message.boundingBox())!;
			const dock = (await addFab(page).boundingBox())!;
			return dock.y - (box.y + box.height);
		})
		.toBeGreaterThanOrEqual(0);
});

test('deletes an Exercise at once from the bar: it shows nowhere and its name is free', async ({
	page
}) => {
	const name = `Pendulum Squat ${crypto.randomUUID().slice(0, 6)}`;
	await addExercise(page, name);
	await expect(more(page)).toHaveCount(0);
	await expect(page.getByRole('main').getByRole('button', { name: 'Archive' })).toHaveCount(0);

	await del(page).click();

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

test('Esc on a focused snackbar closes it, and a sideways swipe closes it too', async ({
	page
}) => {
	const first = `Zercher Squat ${crypto.randomUUID().slice(0, 6)}`;
	await addExercise(page, first);
	await del(page).click();
	await expect(page).toHaveURL(/\/exercises$/);
	await expect(snackbar(page)).toContainText(`${first} deleted`);
	await expect(page.getByRole('heading', { level: 1, name: 'Exercises' })).toBeAttached();
	const undo = snackbar(page).getByRole('button', { name: 'Undo' });
	await undo.focus();
	await expect(undo).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(snackbar(page)).toHaveCount(0);
	expect(await page.evaluate(() => document.activeElement !== document.body)).toBe(true);

	const second = `Belt Squat ${crypto.randomUUID().slice(0, 6)}`;
	await addExercise(page, second);
	await del(page).click();
	await expect(page).toHaveURL(/\/exercises$/);
	const text = snackbar(page).getByText(`${second} deleted`);
	await text.hover({ position: { x: 10, y: 10 } });
	const box = (await text.boundingBox())!;
	await page.mouse.down();
	await page.mouse.move(box.x + 10 + 300, box.y + 10, { steps: 16 });
	await page.mouse.up();
	await expect(snackbar(page)).toHaveCount(0);
});

test('Undo on the snackbar brings a deleted Exercise back, and it stays after a reload', async ({
	page
}) => {
	const name = `Sissy Squat ${crypto.randomUUID().slice(0, 6)}`;
	await addExercise(page, name);
	const overlap = worstFabOverlap(page);
	await del(page).click();
	expect(await overlap).toBeLessThanOrEqual(0);
	await expect(page).toHaveURL(/\/exercises$/);

	await page.waitForTimeout(4500);
	await expect(snackbar(page)).toBeVisible();
	const bar = await page.getByRole('navigation', { name: 'Main' }).boundingBox();
	const dock = await addFab(page).boundingBox();
	const box = await snackbar(page).boundingBox();
	expect(box!.y + box!.height).toBeLessThanOrEqual(dock!.y);
	expect(box!.y + box!.height).toBeLessThanOrEqual(bar!.y);
	expect(await addFab(page).evaluate((fab) => fab.getAnimations().length)).toBe(0);
	await snackbar(page).getByRole('button', { name: 'Undo' }).click();

	await expect(snackbar(page)).toHaveCount(0);
	expect(await addFab(page).boundingBox()).toEqual(dock);
	await expect(page.getByRole('link', { name: /^Added by you/ })).toBeVisible();
	await page.reload();
	await page.getByRole('link', { name: /^Added by you/ }).click();
	await expect(page.getByRole('link', { name: new RegExp(`^${name}`) })).toBeVisible();
});

test('Undo by keyboard on the snackbar gives the focus back to the page', async ({ page }) => {
	const name = `Pin Squat ${crypto.randomUUID().slice(0, 6)}`;
	await addExercise(page, name);
	await del(page).click();
	await expect(page).toHaveURL(/\/exercises$/);
	await expect(page.getByRole('heading', { level: 1, name: 'Exercises' })).toBeAttached();
	const undo = snackbar(page).getByRole('button', { name: 'Undo' });
	await undo.focus();
	await page.keyboard.press('Enter');
	await expect(snackbar(page)).toHaveCount(0);
	expect(await page.evaluate(() => document.activeElement !== document.body)).toBe(true);
});

test("Back closes a row's ⋮ menu and the list stays; Esc closes it too", async ({ page }) => {
	const name = `Box Squat ${crypto.randomUUID().slice(0, 6)}`;
	await addExercise(page, name);
	await page.goto('/exercises/added');

	await more(page).click();
	await expect(page.getByRole('menu', { name: `More actions for ${name}` })).toBeVisible();
	await page.goBack();
	await expect(menu(page)).toBeHidden();
	await expect(page.getByRole('link', { name: new RegExp(`^${name}`) })).toBeVisible();

	await more(page).click();
	await expect(menu(page).getByRole('menuitem', { name: 'Delete' })).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(menu(page)).toBeHidden();
	await expect(more(page)).toBeFocused();
});

test('in search over a list, ⋮ opens one menu, and Esc closes only the menu', async ({ page }) => {
	const name = `Cyclist Squat ${crypto.randomUUID().slice(0, 6)}`;
	await addExercise(page, name);
	await page.goto('/exercises/added');
	await searchFor(page, name);
	await searchView(page)
		.getByRole('button', { name: `More actions for ${name}` })
		.click();
	await expect(menu(page)).toBeVisible();
	await expect(page.locator('[role=menu]')).toHaveCount(1);
	await page.keyboard.press('Escape');
	await expect(menu(page)).toHaveCount(0);
	await expect(searchView(page)).toBeVisible();
});

test('a press outside an open ⋮ menu closes it at once, before any click', async ({ page }) => {
	const name = `Frog Squat ${crypto.randomUUID().slice(0, 6)}`;
	await addExercise(page, name);
	await page.goto('/exercises/added');
	await more(page).first().click();
	await expect(menu(page)).toBeVisible();
	await page.mouse.move(20, 600);
	await page.mouse.down();
	await expect(menu(page)).toHaveCount(0);
	await page.mouse.up();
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
