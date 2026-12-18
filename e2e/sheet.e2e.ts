// The bottom sheet: it closes on a swipe down, and its drag handle is a button that a tap
// or a key can use. A sheet taller than half the screen opens at half height, and the
// handle expands it first. Uses the sheets of the add dialog. Signed out.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { addFromSearch, searchFor } from './search.js';

const dialog = (page: Page) => page.getByRole('dialog', { name: 'New Exercise' });
const muscles = (page: Page) => page.getByRole('dialog', { name: 'Primary muscle' });

/** Opens the add dialog with a name typed, so it has changes. */
async function openAdd(page: Page) {
	await page.goto('/exercises');
	await searchFor(page, 'Sheet Test');
	await addFromSearch(page).click();
	await dialog(page).getByRole('textbox', { name: 'Name' }).fill('Sheet Test Row');
}

/** Drags from the middle of `from` by `dy` px, in small steps. */
async function drag(page: Page, from: Locator, dy: number) {
	const box = (await from.boundingBox())!;
	const x = box.x + box.width / 2;
	const y = box.y + box.height / 2;
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x, y + dy, { steps: 12 });
	await page.mouse.up();
}

test('a swipe down closes a sheet; a short drag lets it spring back', async ({ page }) => {
	await openAdd(page);
	await dialog(page)
		.getByRole('button', { name: /^Primary muscle/ })
		.click();
	await expect(muscles(page)).toBeVisible();
	await page.waitForTimeout(300);

	// A short drag on the sheet's text is no swipe.
	await drag(page, muscles(page).getByText('Primary muscle · pick one'), 30);
	await page.waitForTimeout(300);
	await expect(muscles(page)).toBeVisible();

	await drag(page, muscles(page).getByRole('button', { name: 'Expand sheet' }), 250);

	await expect(muscles(page)).toBeHidden();
	// The sheet closed as Back would: the dialog under it stays, with its changes.
	await expect(dialog(page).getByRole('textbox', { name: 'Name' })).toHaveValue('Sheet Test Row');
});

test('the drag handle is a button with clear contrast: Enter on it expands, then closes a sheet', async ({
	page
}) => {
	await openAdd(page);
	await dialog(page)
		.getByRole('button', { name: /^Primary muscle/ })
		.click();
	const handle = muscles(page).getByRole('button', { name: /sheet$/ });
	// The `muted` color: 4.9:1 on the sheet, above the 3:1 a control needs.
	await expect(handle.locator('span')).toHaveCSS('background-color', 'rgb(139, 143, 152)');

	await handle.focus();
	await page.keyboard.press('Enter');
	await expect(handle).toHaveAccessibleName('Close sheet');
	await page.keyboard.press('Enter');

	await expect(muscles(page)).toBeHidden();
	await expect(dialog(page)).toBeVisible();
});

test('a tall sheet opens at half height; the handle expands it, then closes it', async ({
	page
}) => {
	await openAdd(page);
	await dialog(page)
		.getByRole('button', { name: /^Primary muscle/ })
		.click();
	await expect(muscles(page)).toBeVisible();
	const viewport = page.viewportSize()!;
	// The sheet moves on the 500ms spatial spring; wait until it settles at half height.
	await expect
		.poll(async () => (await muscles(page).boundingBox())!.height)
		.toBeLessThanOrEqual(viewport.height / 2 + 1);
	const half = (await muscles(page).boundingBox())!;

	await muscles(page).getByRole('button', { name: 'Expand sheet' }).click();
	await page.waitForTimeout(300);
	const full = (await muscles(page).boundingBox())!;
	expect(full.height).toBeGreaterThan(half.height);

	await muscles(page).getByRole('button', { name: 'Close sheet' }).click();
	await expect(muscles(page)).toBeHidden();
	await expect(dialog(page)).toBeVisible();
});
