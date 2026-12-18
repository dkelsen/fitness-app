// The dev-only sample data page (/dev/sample-data): it makes Added by you and Archived show
// on Exercises, and removes them again. On in the end-to-end build, as in `vite dev`.
// Signed out.
import { expect, test } from '@playwright/test';

test('sample data shows Added by you and Archived on Exercises, and goes away again', async ({
	page
}) => {
	// It does not add itself in the end-to-end build: only `vite dev` does that.
	await page.goto('/exercises');
	await expect(page.getByRole('main').getByRole('link', { name: /^Added by you/ })).toHaveCount(0);

	await page.goto('/settings');
	await page.getByRole('link', { name: 'Dev: sample data' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Sample data' })).toBeVisible();
	await page.getByRole('button', { name: 'Add sample data' }).click();
	await expect(page.getByText('Sample data added.')).toBeVisible();
	// Running it twice adds nothing more.
	await page.getByRole('button', { name: 'Add sample data' }).click();
	await expect(page.getByText('Sample data added.')).toBeVisible();

	await page.getByRole('link', { name: 'Exercises', exact: true }).click();
	const main = page.getByRole('main');
	await expect(main.getByRole('link', { name: 'Added by you 3' })).toBeVisible();
	await expect(main.getByRole('link', { name: 'Archived 3' })).toBeVisible();

	await page.goto('/dev/sample-data');
	await page.getByRole('button', { name: 'Remove sample data' }).click();
	await expect(page.getByText('Sample data removed.')).toBeVisible();

	await page.goto('/exercises');
	await expect(main.getByRole('link', { name: /^All Exercises/ })).toBeVisible();
	await expect(main.getByRole('link', { name: /^Added by you/ })).toHaveCount(0);
	await expect(main.getByRole('link', { name: /^Archived/ })).toHaveCount(0);
});
