import { expect, test, type Page } from '@playwright/test';
import { ELSEWHERE, comeFromElsewhere } from './elsewhere.js';
import { OWNER_EMAIL, signIn } from './fake-google/browser.js';

const account = (page: Page) => page.getByRole('region', { name: 'Account & sync' });

test('sign in → Settings shows the email and is the current destination', async ({ page }) => {
	await signIn(page);

	await expect(account(page).getByText(OWNER_EMAIL, { exact: true })).toBeVisible();
	await expect(account(page).getByText('SIGNED IN WITH GOOGLE', { exact: true })).toBeVisible();
	await expect(account(page).getByText('ON', { exact: true })).toBeVisible();
	await expect(account(page).getByText('Last synced just now', { exact: true })).toBeVisible();
	await expect(account(page).getByText('All changes synced', { exact: true })).toBeVisible();
	await expect(account(page).getByRole('button', { name: 'Sign out' })).toBeVisible();

	const settings = page
		.getByRole('navigation', { name: 'Main' })
		.getByRole('button', { name: 'Settings' });
	await expect(settings).toHaveAttribute('aria-current', 'page');
	await expect(account(page).getByText('Not signed in', { exact: true })).toHaveCount(0);
});

test('sign in → back lands on Home, and back again leaves the app', async ({ page }) => {
	await comeFromElsewhere(page);
	await signIn(page);
	await expect(account(page).getByText(OWNER_EMAIL, { exact: true })).toBeVisible();

	await page.goBack();

	await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible();
	await expect(page).toHaveURL('/');
	await page.goBack();
	await expect(page).toHaveURL(ELSEWHERE);
});

const signOutDialog = (page: Page) => page.getByRole('alertdialog', { name: 'Sign out?' });

async function openSignOutDialog(page: Page) {
	await signIn(page);
	await account(page).getByRole('button', { name: 'Sign out' }).click();
	await expect(signOutDialog(page)).toBeVisible();
	await expect(signOutDialog(page)).toContainText(
		'Your data stays on this device. It stops syncing until you sign in again.'
	);
}

test('sign out → confirmation dialog → signed out', async ({ page }) => {
	await openSignOutDialog(page);

	await signOutDialog(page).getByRole('button', { name: 'Sign out' }).click();

	await expect(signOutDialog(page)).toBeHidden();
	await expect(account(page).getByText('Not signed in', { exact: true })).toBeVisible();
	// The server ended the auth session too.
	await page.reload();
	await expect(account(page).getByText('Not signed in', { exact: true })).toBeVisible();
	await expect(account(page).getByText(OWNER_EMAIL, { exact: true })).toHaveCount(0);
});

test('Cancel on the sign-out dialog keeps the auth session', async ({ page }) => {
	await openSignOutDialog(page);

	await signOutDialog(page).getByRole('button', { name: 'Cancel' }).click();

	await expect(signOutDialog(page)).toBeHidden();
	await expect(account(page).getByText(OWNER_EMAIL, { exact: true })).toBeVisible();
	await page.reload();
	await expect(account(page).getByText(OWNER_EMAIL, { exact: true })).toBeVisible();
});

test('back with the sign-out dialog open closes it and Settings stays', async ({ page }) => {
	await openSignOutDialog(page);

	await page.goBack();

	await expect(signOutDialog(page)).toBeHidden();
	await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
	await expect(account(page).getByText(OWNER_EMAIL, { exact: true })).toBeVisible();
});

test('no email-and-password or sign-up route exists', async ({ page, request }) => {
	for (const path of ['/api/auth/sign-up/email', '/api/auth/sign-in/email']) {
		const response = await request.post(path, {
			data: { email: OWNER_EMAIL, password: 'a-password-123', name: 'Someone' }
		});
		expect(response.status(), path).toBe(404);
	}
	for (const path of ['/sign-up', '/signup', '/register', '/sign-in', '/login']) {
		// The service worker may answer with the app shell, so check what the page shows.
		await page.goto(path);
		await expect(page.getByRole('heading', { level: 1, name: 'Nothing here' }), path).toBeVisible();
		await expect(page.getByRole('textbox'), path).toHaveCount(0);
	}
});

test('every page works signed out, with no redirect to sign in', async ({ page }) => {
	for (const [path, title] of [
		['/', 'Home'],
		['/programs', 'Programs'],
		['/exercises', 'Exercises'],
		['/history', 'History'],
		['/settings', 'Settings']
	]) {
		await page.goto(path);
		await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
		await expect(page).toHaveURL(path);
	}
	await expect(account(page).getByText('Not signed in', { exact: true })).toBeVisible();
});

test('the sign-out dialog takes focus, its buttons are 48px tall, and Cancel gives focus back', async ({
	page
}) => {
	await openSignOutDialog(page);
	await expect(signOutDialog(page)).toBeFocused();
	for (const name of ['Cancel', 'Sign out']) {
		const box = await signOutDialog(page).getByRole('button', { name, exact: true }).boundingBox();
		expect(box!.height).toBeGreaterThanOrEqual(48);
	}

	await signOutDialog(page).getByRole('button', { name: 'Cancel' }).click();

	await expect(account(page).getByRole('button', { name: 'Sign out' })).toBeFocused();
});
