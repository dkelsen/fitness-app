import { expect, test, type Page } from '@playwright/test';
import { ELSEWHERE, comeFromElsewhere } from './elsewhere.js';

const menuButton = (page: Page) => page.getByRole('button', { name: 'Menu', exact: true });
const menu = (page: Page) => page.getByRole('dialog', { name: 'Menu' });

async function pick(page: Page, section: string) {
	await menuButton(page).click();
	await menu(page).getByRole('button', { name: section }).click();
	await expect(menu(page)).toBeHidden();
	await expect(page.getByRole('heading', { level: 1, name: section })).toBeVisible();
}

test('Today → menu → Programs → back lands on Today', async ({ page }) => {
	await page.goto('/');
	await pick(page, 'Programs');

	await page.goBack();

	await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();
	await expect(page).toHaveURL('/');
});

test('back from Today leaves the app', async ({ page }) => {
	await comeFromElsewhere(page);
	await page.goto('/');
	await pick(page, 'Programs');
	await page.goBack();
	await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();

	await page.goBack();

	await expect(page).toHaveURL(ELSEWHERE);
});

test('opened at /programs → back lands on Today, and back again leaves the app', async ({
	page
}) => {
	await comeFromElsewhere(page);
	await page.goto('/programs');
	await expect(page.getByRole('heading', { level: 1, name: 'Programs' })).toBeVisible();

	await page.goBack();

	await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();
	await expect(page).toHaveURL('/');
	await page.goBack();
	await expect(page).toHaveURL(ELSEWHERE);
});

test('opened at /programs → picking Today stays in the app', async ({ page }) => {
	await comeFromElsewhere(page);
	await page.goto('/programs');
	await expect(page.getByRole('heading', { level: 1, name: 'Programs' })).toBeVisible();

	await pick(page, 'Today');

	await expect(page).toHaveURL('/');
	await page.goBack();
	await expect(page).toHaveURL(ELSEWHERE);
});

test('back with the menu open closes it and the page stays', async ({ page }) => {
	await page.goto('/');
	await pick(page, 'Exercises');
	await menuButton(page).click();
	await expect(menu(page)).toBeVisible();

	await page.goBack();

	await expect(menu(page)).toBeHidden();
	await expect(page.getByRole('heading', { level: 1, name: 'Exercises' })).toBeVisible();
	await page.goBack();
	await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();
});

test('picking the current section closes the menu and adds no history entry', async ({ page }) => {
	await page.goto('/');
	await pick(page, 'Settings');

	await pick(page, 'Settings');

	await page.goBack();
	await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();
});

test('the menu shows the current section in lime and the ≡ dot is off', async ({ page }) => {
	const lime = 'rgb(198, 244, 50)';
	await page.goto('/');
	await pick(page, 'History');

	await expect(page.getByRole('button', { name: "Menu, changes can't sync" })).toHaveCount(0);
	await menuButton(page).click();

	await expect(menu(page).getByRole('button', { name: 'History' })).toHaveCSS('color', lime);
	for (const other of ['Today', 'Programs', 'Exercises', 'Settings']) {
		await expect(menu(page).getByRole('button', { name: other })).not.toHaveCSS('color', lime);
	}
});

/** Goes one level deeper inside Programs, to a page that exists only in tests. */
async function goDeepInPrograms(page: Page) {
	// No real page links deeper yet, so add a link and follow it as a user would.
	await page.evaluate(() => {
		const link = document.createElement('a');
		link.href = '/programs/test-deep';
		link.textContent = 'Deeper';
		document.querySelector('main')!.append(link);
	});
	await page.getByRole('link', { name: 'Deeper' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Deep page' })).toBeVisible();
}

test('picking a section from deep inside another lands at its top', async ({ page }) => {
	await page.goto('/');
	await pick(page, 'Programs');
	await goDeepInPrograms(page);

	await pick(page, 'History');

	await page.goBack();
	await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();
});

test('picking the section you are deep inside lands at its top', async ({ page }) => {
	await page.goto('/');
	await pick(page, 'Programs');
	await goDeepInPrograms(page);

	await pick(page, 'Programs');

	await expect(page).toHaveURL('/programs');
	await page.goBack();
	await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();
});

test('Today → Programs → menu → History → back lands on Today', async ({ page }) => {
	await page.goto('/');
	await pick(page, 'Programs');
	await pick(page, 'History');

	await page.goBack();

	await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();
	await expect(page).toHaveURL('/');
});
