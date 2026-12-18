import { expect, test, type Page } from '@playwright/test';
import { ELSEWHERE, comeFromElsewhere } from './elsewhere.js';

const goToHome = (page: Page) => page.getByRole('button', { name: 'Go to Home' });
const home = (page: Page) => page.getByRole('heading', { level: 1, name: 'Home' });

/** Where a page's title sits and how it looks, to compare with the top-level pages. */
async function titleLook(page: Page, name: string) {
	const title = page.getByRole('heading', { level: 1, name });
	await expect(title).toBeVisible();
	const box = (await title.boundingBox())!;
	const font = await title.evaluate((el) => {
		const style = getComputedStyle(el);
		return { size: style.fontSize, weight: style.fontWeight, family: style.fontFamily };
	});
	return { x: box.x, y: box.y, font };
}

test('an unknown URL says nothing is here, laid out like the top-level pages', async ({ page }) => {
	await page.goto('/programs');
	const programs = await titleLook(page, 'Programs');

	await page.goto('/no-such-page');

	expect(await titleLook(page, 'Nothing here')).toEqual(programs);
	await expect(page.getByRole('main')).toContainText("This page doesn't exist.");
	await expect(goToHome(page)).toBeVisible();
	await expect(page.getByRole('button', { name: 'Try again' })).toHaveCount(0);
	await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
});

test('opened at an unknown URL → Go to Home → back leaves the app', async ({ page }) => {
	await comeFromElsewhere(page);
	await page.goto('/no-such-page');
	await expect(page.getByRole('heading', { level: 1, name: 'Nothing here' })).toBeVisible();

	await goToHome(page).click();

	await expect(home(page)).toBeVisible();
	await expect(page).toHaveURL('/');
	await page.goBack();
	await expect(page).toHaveURL(ELSEWHERE);
});

test('opened at an unknown URL → back lands on Home, and back again leaves the app', async ({
	page
}) => {
	await comeFromElsewhere(page);
	await page.goto('/no-such-page');
	await expect(page.getByRole('heading', { level: 1, name: 'Nothing here' })).toBeVisible();

	await page.goBack();

	await expect(home(page)).toBeVisible();
	await page.goBack();
	await expect(page).toHaveURL(ELSEWHERE);
});

test('a link to a missing page inside Programs → Go to Home → back leaves the app', async ({
	page
}) => {
	await comeFromElsewhere(page);
	await page.goto('/programs');
	await expect(page.getByRole('heading', { level: 1, name: 'Programs' })).toBeVisible();
	await page.evaluate(() => {
		const link = document.createElement('a');
		link.href = '/programs/no-such-program';
		link.textContent = 'Missing';
		document.querySelector('main')!.append(link);
	});
	await page.getByRole('link', { name: 'Missing' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Nothing here' })).toBeVisible();

	await goToHome(page).click();

	await expect(home(page)).toBeVisible();
	await page.goBack();
	await expect(page).toHaveURL(ELSEWHERE);
});

test('any other error shows a short generic message on the same layout', async ({ page }) => {
	await page.goto('/programs');
	const programs = await titleLook(page, 'Programs');

	// A page that fails with a 500, only in the end-to-end build.
	await page.goto('/programs/test-error');

	expect(await titleLook(page, 'Something went wrong')).toEqual(programs);
	await expect(page.getByRole('main')).toContainText("This page couldn't load.");
	await expect(page.getByRole('heading', { level: 1, name: 'Nothing here' })).toHaveCount(0);

	// Try again loads the same page again.
	const reloaded = page.waitForEvent('load');
	await page.getByRole('button', { name: 'Try again' }).click();
	await reloaded;
	await expect(page).toHaveURL(/\/programs\/test-error$/);
	await expect(page.getByRole('heading', { level: 1, name: 'Something went wrong' })).toBeVisible();
	await goToHome(page).click();
	await expect(home(page)).toBeVisible();
});
