// The app's shell: the top app bar on every page (← on sub-pages, actions, collapse on
// scroll), and the M3 rules for the Muscle picker and the sign-in and sign-out dialogs.
import { expect, test, type Page } from '@playwright/test';
import { ELSEWHERE, comeFromElsewhere } from './elsewhere.js';
import { OWNER_EMAIL, pickGoogleAccount, signIn } from './fake-google/browser.js';

const back = (page: Page) =>
	page.getByRole('main').getByRole('button', { name: 'Back', exact: true });
const title = (page: Page, name: string) =>
	page.getByRole('heading', { level: 1, name, exact: true });
const addSheet = (page: Page) => page.getByRole('dialog', { name: 'New Exercise' });
const primarySheet = (page: Page) => page.getByRole('dialog', { name: 'Primary muscle' });

test('the top-level pages have a title and no ←', async ({ page }) => {
	for (const [path, name] of [
		['/', 'Home'],
		['/programs', 'Programs'],
		['/exercises', 'Exercises'],
		['/history', 'History'],
		['/settings', 'Settings']
	]) {
		await page.goto(path);
		await expect(title(page, name)).toBeVisible();
		await expect(back(page), path).toHaveCount(0);
	}
});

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

test('the bar stays at the top on scroll and shows the title small once the headline is under it', async ({
	page
}) => {
	await page.goto('/exercises/all');
	const row = page.getByRole('main').locator('header');
	const small = row.getByText('All Exercises', { exact: true });
	await expect(small).toHaveCSS('opacity', '0');
	// The list loads after the page shows (from the device store). Until it is there, the
	// page is too short to scroll.
	await expect(page.getByRole('main').getByText(/^\d+ Exercises$/)).toBeVisible();

	await page.locator('#page-scroll').evaluate((element) => element.scrollTo(0, 600));
	await expect
		.poll(() => page.locator('#page-scroll').evaluate((element) => element.scrollTop))
		.toBeGreaterThan(200);

	await expect(small).toHaveCSS('opacity', '1');
	expect((await row.boundingBox())!.y).toBe(0);
	await expect(back(page)).toBeInViewport();
});

test('the primary Muscle is a radio group: one choice, a tap picks it and closes the sheet', async ({
	page
}) => {
	await page.goto('/exercises');
	await page.getByRole('button', { name: 'Add Exercise' }).click();
	await addSheet(page)
		.getByRole('button', { name: /^Primary muscle/ })
		.click();
	const group = primarySheet(page).getByRole('radiogroup', { name: 'Primary muscle' });
	await expect(group.getByRole('radio', { checked: true })).toHaveCount(0);

	await group.getByRole('radio', { name: 'Glutes', exact: true }).click();

	await expect(primarySheet(page)).toBeHidden();
	await expect(addSheet(page).getByRole('button', { name: /^Primary muscle/ })).toContainText(
		'Glutes'
	);
	await addSheet(page)
		.getByRole('button', { name: /^Primary muscle/ })
		.click();
	await expect(group.getByRole('radio', { checked: true })).toHaveAccessibleName('Glutes');
});

test('the arrow keys move the primary Muscle without closing the sheet; Space confirms', async ({
	page
}) => {
	await page.goto('/exercises');
	await page.getByRole('button', { name: 'Add Exercise' }).click();
	const pick = addSheet(page).getByRole('button', { name: /^Primary muscle/ });
	await pick.click();
	await primarySheet(page).getByRole('radio', { name: 'Glutes', exact: true }).click();
	await pick.click();
	await expect(primarySheet(page).getByRole('radio', { name: 'Glutes' })).toBeVisible();
	await primarySheet(page).getByRole('radio', { name: 'Glutes' }).focus();

	await page.keyboard.press('ArrowDown');

	await expect(primarySheet(page)).toBeVisible();
	await expect(primarySheet(page).getByRole('radio', { checked: true })).not.toHaveAccessibleName(
		'Glutes'
	);
	await page.keyboard.press(' ');
	await expect(primarySheet(page)).toBeHidden();
	await expect(pick).not.toContainText('Glutes');
});

test('the secondary Muscles are checkboxes, and the primary one is disabled there', async ({
	page
}) => {
	await page.goto('/exercises');
	await page.getByRole('button', { name: 'Add Exercise' }).click();
	await addSheet(page)
		.getByRole('button', { name: /^Primary muscle/ })
		.click();
	await primarySheet(page).getByRole('radio', { name: 'Quads', exact: true }).click();
	await addSheet(page)
		.getByRole('button', { name: /^Secondary muscle/ })
		.click();
	const sheet = page.getByRole('dialog', { name: 'Secondary muscles' });

	await sheet.getByRole('checkbox', { name: 'Glutes', exact: true }).click();
	await sheet.getByRole('checkbox', { name: 'Hamstrings', exact: true }).click();

	await expect(sheet.getByRole('checkbox', { checked: true })).toHaveCount(2);
	await expect(sheet.getByRole('checkbox', { name: 'Quads', exact: true })).toBeDisabled();
	await expect(sheet).toBeVisible();
});

test('Sign out is not red, on Settings or in its dialog: signing out keeps the data', async ({
	page
}) => {
	await signIn(page);
	const account = page.getByRole('region', { name: 'Account & sync' });
	const red = 'rgb(255, 93, 93)';
	const signOut = account.getByRole('button', { name: 'Sign out' });
	await expect(signOut).not.toHaveCSS('color', red);

	await signOut.click();

	const confirm = page
		.getByRole('alertdialog', { name: 'Sign out?' })
		.getByRole('button', { name: 'Sign out' });
	await expect(confirm).toBeVisible();
	await expect(confirm).not.toHaveCSS('color', red);
});

test('the Sign out dialog closes on Esc, scrim and Back, and keeps Tab inside it', async ({
	page
}) => {
	await signIn(page);
	const opener = page.getByRole('region', { name: 'Account & sync' }).getByRole('button', {
		name: 'Sign out'
	});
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
	await expect(dialog).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(dialog.getByRole('button', { name: 'Sign out' })).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();

	// A tap on the scrim closes it.
	await page.mouse.click(10, 10);
	await expect(dialog).toHaveCount(0);

	// Back closes it and stays on Settings, still signed in.
	await opener.click();
	await expect(dialog).toBeVisible();
	await page.goBack();
	await expect(dialog).toHaveCount(0);
	await expect(page).toHaveURL(/\/settings$/);
	await expect(opener).toBeVisible();
});

test('"Use another account" on the denied dialog opens Google again and can sign in', async ({
	page
}) => {
	await signIn(page, 'someone.else@example.com');
	const denied = page.getByRole('alertdialog', { name: "Can't sign in with this account" });
	await expect(denied).toBeVisible();
	await pickGoogleAccount(page.context(), { email: OWNER_EMAIL });

	await denied.getByRole('button', { name: 'Use another account' }).click();

	await expect(page.getByText(OWNER_EMAIL, { exact: true })).toBeVisible();
	await expect(denied).toBeHidden();
});
