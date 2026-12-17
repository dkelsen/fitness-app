// The dev-only component gallery (/dev/components). It is on in the end-to-end build, as
// in `vite dev`; production-build.e2e.ts checks that a production build has no gallery.
// Signed out.
import { expect, test } from '@playwright/test';

test('Settings links to the gallery, and its basic dialog closes on Esc, scrim and Back', async ({
	page
}) => {
	await page.goto('/settings');
	await page.getByRole('link', { name: 'Dev: component gallery' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Components' })).toBeVisible();

	const opener = page.getByRole('button', { name: 'Dialog' }).first();
	const dialog = page.getByRole('alertdialog', { name: 'Sign out?' });

	// Esc closes it, and focus goes back to the button that opened it.
	await opener.click();
	await expect(dialog).toBeVisible();
	await expect(dialog).toContainText('Your data stays on this device.');
	await expect(dialog).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(dialog).toHaveCount(0);
	await expect(opener).toBeFocused();

	// Tab stays inside it: Cancel, Sign out, then Cancel again. The confirm is last.
	await opener.click();
	await page.keyboard.press('Tab');
	await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(dialog.getByRole('button', { name: 'Sign out' })).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();

	// A tap on the scrim closes it.
	await page.mouse.click(10, 10);
	await expect(dialog).toHaveCount(0);

	// Back closes it and stays on the gallery.
	await opener.click();
	await expect(dialog).toBeVisible();
	await page.goBack();
	await expect(dialog).toHaveCount(0);
	await expect(page).toHaveURL(/\/dev\/components$/);
});

test('an Exercise marked as used on the gallery shows Archive, then Restore', async ({ page }) => {
	await page.goto('/dev/components');
	await page.getByRole('button', { name: 'Mark Barbell Bench Press as used' }).click();
	await expect(page.getByText('Barbell Bench Press: marked as used')).toBeVisible();

	await page.getByRole('link', { name: 'Open Exercises' }).click();
	const menu = page.getByRole('button', { name: 'More actions for Barbell Bench Press' });
	await menu.click();
	await expect(page.getByRole('menuitem')).toHaveText(['Archive']);
	await page.getByRole('menuitem', { name: 'Archive' }).click();
	await expect(page.getByText('Barbell Bench Press archived')).toBeVisible();

	await page.goto('/exercises/archived');
	await page.getByRole('button', { name: 'More actions for Barbell Bench Press' }).click();
	await expect(page.getByRole('menuitem')).toHaveText(['Restore']);
});

test('the gallery shows search and the FAB: search opens full screen, the FAB opens the form', async ({
	page
}) => {
	await page.goto('/dev/components');
	await page.getByRole('button', { name: 'Search squats', exact: true }).click();
	const view = page.getByRole('dialog', { name: 'Search squats' });
	await view.getByRole('searchbox', { name: 'Search squats' }).fill('front');
	await expect(view.getByText('Front Squat')).toBeVisible();
	await view.getByRole('searchbox', { name: 'Search squats' }).fill('zercher');
	await expect(view.getByRole('button', { name: 'Add “zercher”' })).toBeVisible();
	await page.goBack();
	await expect(view).toHaveCount(0);

	await page.getByRole('button', { name: 'Add example' }).click();
	await expect(page.getByRole('dialog', { name: 'New Exercise' })).toBeVisible();
});
