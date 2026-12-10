import { expect, test } from '@playwright/test';

test('Today says there is no Program yet and links to Programs', async ({ page }) => {
	await page.goto('/');

	const main = page.getByRole('main');
	await expect(main.getByText('NO PROGRAM YET')).toBeVisible();
	await expect(main).toContainText(
		'Build one in Programs, then start a Cycle. Your next Workout Day shows here.'
	);

	await main.getByRole('link', { name: 'Programs' }).click();
	await expect(page).toHaveURL(/\/programs$/);
	await expect(page.getByRole('heading', { level: 1, name: 'Programs' })).toBeVisible();
});
