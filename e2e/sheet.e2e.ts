import { expect, test, type Locator, type Page } from '@playwright/test';
import { addFromSearch, searchFor } from './search.js';

const dialog = (page: Page) => page.getByRole('dialog', { name: 'New Exercise' });
const muscles = (page: Page) => page.getByRole('dialog', { name: 'Primary muscle' });

async function openAdd(page: Page) {
	await page.goto('/exercises');
	await searchFor(page, 'Sheet Test');
	await addFromSearch(page).click();
	await dialog(page).getByRole('textbox', { name: 'Name' }).fill('Sheet Test Row');
}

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

	await drag(page, muscles(page).getByText('Primary muscle · pick one'), 30);
	await page.waitForTimeout(300);
	await expect(muscles(page)).toBeVisible();

	await drag(page, muscles(page).getByRole('button', { name: 'Expand sheet' }), 250);

	await expect(muscles(page)).toBeHidden();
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
