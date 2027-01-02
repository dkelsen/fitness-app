import { expect, test } from '@playwright/test';

test('each top-level page loads from the production build, and Settings shows its version and build date', async ({
	page
}) => {
	for (const [path, title] of [
		['/', 'Home'],
		['/programs', 'Programs'],
		['/exercises', 'Exercises'],
		['/progress', 'Progress'],
		['/settings', 'Settings']
	]) {
		await page.goto(path);
		await expect(page.getByRole('heading', { level: 1, name: title }), path).toBeVisible();
	}

	const about = page.getByRole('region', { name: 'About' });
	await expect(about.getByText('Version', { exact: true })).toBeVisible();
	await expect(about.getByText('e2e1234', { exact: true })).toBeVisible();
	await expect(about.getByText('Built 9 Dec 2026', { exact: true })).toBeVisible();
});
