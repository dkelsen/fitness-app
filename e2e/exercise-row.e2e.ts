// A row in an Exercise list: its one item action (Delete here, as nothing refers to an
// Exercise yet) is behind a right-to-left swipe and in the row's ⋮ menu. A full swipe
// deletes at once, with Undo. Signed out, so each test has only its own Exercises.
import { expect, test, type Locator, type Page } from '@playwright/test';

const field = (page: Page) => page.getByRole('searchbox', { name: 'Search or add' });
const snackbar = (page: Page) => page.getByRole('status');
const link = (page: Page, name: string) => page.getByRole('link', { name: new RegExp(`^${name}`) });
/** The swipeable row around the link to `name`. */
const row = (page: Page, name: string) => page.locator('.exrow', { has: link(page, name) });
/** The part of the row that moves. */
const front = (page: Page, name: string) => row(page, name).locator('.front');

/** Adds an Exercise, then opens "Added by you", where it is the only row. */
async function addAndList(page: Page, name: string) {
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
	await page.goto('/exercises/added');
	await expect(link(page, name)).toBeVisible();
	// The row's actions appear once the Exercises are read.
	await expect(row(page, name).getByRole('button', { name: /^More actions/ })).toBeVisible();
}

/** Drags from the right part of `target` by (dx, dy) px in small steps, then lets go. */
async function drag(page: Page, target: Locator, dx: number, dy = 0) {
	const box = (await target.boundingBox())!;
	const x = box.x + box.width - 100;
	const y = box.y + box.height / 2;
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x + dx, y + dy, { steps: 16 });
	await page.mouse.up();
}

const unique = (name: string) => `${name} ${crypto.randomUUID().slice(0, 6)}`;

test('a full swipe deletes the row at once; Undo brings it back', async ({ page }) => {
	const name = unique('Swipe Squat');
	await addAndList(page, name);
	const width = (await row(page, name).boundingBox())!.width;

	await drag(page, row(page, name), -Math.ceil(width * 0.7));

	await expect(snackbar(page)).toContainText(`${name} deleted`);
	await expect(link(page, name)).toHaveCount(0);
	await snackbar(page).getByRole('button', { name: 'Undo' }).click();
	await expect(link(page, name)).toBeVisible();
});

test('a short swipe opens the row on its Delete; a tap on the row closes it and opens nothing', async ({
	page
}) => {
	const name = unique('Open Squat');
	await addAndList(page, name);

	await drag(page, row(page, name), -70);

	const action = row(page, name).getByRole('button', { name: 'Delete', exact: true });
	await expect(action).toBeVisible();
	await expect(front(page, name)).toHaveCSS('transform', /matrix/);
	await link(page, name).click();
	await expect(front(page, name)).toHaveCSS('transform', 'none');
	await expect(page).toHaveURL(/\/exercises\/added$/);
	await expect(snackbar(page)).toHaveCount(0);
});

test('past the full-swipe point the action area fills with the danger color', async ({ page }) => {
	const name = unique('Arm Squat');
	await addAndList(page, name);
	const box = (await row(page, name).boundingBox())!;
	const behind = row(page, name).locator('.behind');
	const x = box.x + box.width - 20;
	const y = box.y + box.height / 2;

	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x - 70, y, { steps: 8 });
	const faint = await behind.evaluate((element) => getComputedStyle(element).backgroundColor);
	await page.mouse.move(x - box.width * 0.75, y, { steps: 8 });
	// The `danger` token, full.
	await expect(behind).toHaveCSS('background-color', 'rgb(255, 93, 93)');
	expect(faint).not.toBe('rgb(255, 93, 93)');
	// Back short of the point, the swipe stops short of a delete.
	await page.mouse.move(x - 70, y, { steps: 8 });
	await page.mouse.up();
	await expect(snackbar(page)).toHaveCount(0);
	await expect(link(page, name)).toBeVisible();
});

test('a drag that starts up or down never moves the row', async ({ page }) => {
	const name = unique('Scroll Squat');
	await addAndList(page, name);

	await drag(page, row(page, name), -40, 60);

	await expect(front(page, name)).toHaveCSS('transform', 'none');
	await expect(snackbar(page)).toHaveCount(0);
});

test('the row ⋮ menu has the same one action: Delete, at once with Undo', async ({ page }) => {
	const name = unique('Menu Squat');
	await addAndList(page, name);

	await row(page, name)
		.getByRole('button', { name: `More actions for ${name}` })
		.click();
	await expect(page.getByRole('menu').getByRole('menuitem')).toHaveText(['Delete']);
	await page.getByRole('menu').getByRole('menuitem', { name: 'Delete' }).click();

	await expect(snackbar(page)).toContainText(`${name} deleted`);
	await expect(link(page, name)).toHaveCount(0);
	await expect(page).toHaveURL(/\/exercises\/added$/);
});
