import { expect, test, type Page } from '@playwright/test';
import { ELSEWHERE, comeFromElsewhere } from './elsewhere.js';
import { OWNER_EMAIL, pickGoogleAccount, signIn } from './fake-google/browser.js';

const back = (page: Page) =>
	page.getByRole('main').getByRole('button', { name: 'Back', exact: true });
const title = (page: Page, name: string) =>
	page.getByRole('heading', { level: 1, name, exact: true });

test('← on each Exercises sub-page goes up to Exercises, as Back does', async ({ page }) => {
	for (const [path, name] of [
		['/exercises/all', 'All Exercises'],
		['/exercises/archived', 'Archived'],
		['/exercises/legs', 'Legs']
	]) {
		await page.goto('/exercises');
		await page.goto(path);
		await expect(title(page, name)).toBeVisible();

		await back(page).click();

		await expect(page, path).toHaveURL(/\/exercises$/);
		await expect(title(page, 'Exercises')).toBeVisible();
	}
});

test('← on an Exercise page goes back to the page it came from', async ({ page }) => {
	await page.goto('/exercises/arms');
	await page.getByRole('link', { name: 'Barbell Curl', exact: true }).click();
	await expect(title(page, 'Barbell Curl')).toBeVisible();
	const box = (await back(page).boundingBox())!;
	expect(box.width).toBeGreaterThanOrEqual(48);
	expect(box.height).toBeGreaterThanOrEqual(48);

	await back(page).click();

	await expect(page).toHaveURL(/\/exercises\/arms$/);
	await expect(title(page, 'Arms')).toBeVisible();
});

test('opened at a sub-page, ← climbs to its parent, then Back lands on Home', async ({ page }) => {
	await comeFromElsewhere(page);
	await page.goto('/exercises/all');
	await expect(title(page, 'All Exercises')).toBeVisible();

	await back(page).click();
	await expect(page).toHaveURL(/\/exercises$/);
	await page.goBack();
	await expect(title(page, 'Home')).toBeVisible();
	await page.goBack();
	await expect(page).toHaveURL(ELSEWHERE);
});

test('"Use another account" on the denied dialog opens Google again and can sign in', async ({
	page
}) => {
	await signIn(page, 'someone.else@example.com');
	const denied = page.getByRole('alertdialog', { name: 'Use another Google account?' });
	await expect(denied).toBeVisible();
	await pickGoogleAccount(page.context(), { email: OWNER_EMAIL });

	await denied.getByRole('button', { name: 'Use another account' }).click();

	await expect(page.getByText(OWNER_EMAIL, { exact: true })).toBeVisible();
	await expect(denied).toBeHidden();
});
