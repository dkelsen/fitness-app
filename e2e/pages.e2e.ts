import { expect, test } from '@playwright/test';

test('Home says there is no Program yet and links to Programs', async ({ page }) => {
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

test('only Home shows the FitAlly label above its content', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('main').getByText('FitAlly', { exact: true })).toBeVisible();

	for (const [path, title] of [
		['/programs', 'Programs'],
		['/exercises', 'Exercises'],
		['/history', 'History'],
		['/settings', 'Settings']
	]) {
		await page.goto(path);
		await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
		await expect(page.getByRole('main').getByText('FitAlly', { exact: true }), path).toHaveCount(0);
	}
});

test('/exercises shows how many Exercises there are and All Exercises', async ({ page }) => {
	await page.goto('/exercises');

	const main = page.getByRole('main');
	await expect(main.getByText(/^\d+ Exercises?$/)).toBeVisible();
	await expect(main.getByRole('link', { name: /^All Exercises/ })).toBeVisible();
});

const emptyCards = [
	{
		path: '/programs',
		title: 'No Programs yet',
		text: 'A Program is your plan: its Workout Days, Exercises and Prescriptions.'
	},
	{
		path: '/history',
		title: 'No Workout Sessions yet',
		text: 'Every Lifting, Free Lifting and Cardio Session you log lands here.'
	}
];

test('Settings shows the signed-out account and the way to sign in', async ({ page }) => {
	await page.goto('/settings');

	const account = page.getByRole('region', { name: 'Account & sync' });
	await expect(account.getByText('Not signed in', { exact: true })).toBeVisible();
	await expect(account.getByText('YOUR DATA STAYS ON THIS DEVICE', { exact: true })).toBeVisible();
	await expect(account.getByText('LOCAL', { exact: true })).toBeVisible();
	await expect(account.getByRole('button', { name: 'Sign in with Google to sync' })).toBeVisible();
});

test('Settings shows the version and build date', async ({ page }) => {
	await page.goto('/settings');

	const about = page.getByRole('region', { name: 'About' });
	await expect(about.getByText('Version', { exact: true })).toBeVisible();
	// The webServer builds with APP_VERSION and APP_BUILD_DATE (see playwright.config.ts).
	await expect(about.getByText('e2e1234', { exact: true })).toBeVisible();
	await expect(about.getByText('BUILT 9 DEC 2026', { exact: true })).toBeVisible();
});

for (const path of ['/', '/programs', '/exercises', '/history', '/settings']) {
	test(`${path} has no way to start a Workout Session yet`, async ({ page }) => {
		await page.goto(path);
		await expect(page.getByRole('main')).toBeVisible();

		for (const name of [/^start$/i, /\+\s*cardio/i, /\+\s*free lift/i]) {
			await expect(page.getByRole('button', { name })).toHaveCount(0);
			await expect(page.getByRole('link', { name })).toHaveCount(0);
			await expect(page.getByText(name)).toHaveCount(0);
		}
	});
}

for (const { path, title, text } of emptyCards) {
	test(`${path} shows its empty card`, async ({ page }) => {
		await page.goto(path);

		const main = page.getByRole('main');
		await expect(main.getByText(title, { exact: true })).toBeVisible();
		await expect(main.getByText(text, { exact: true })).toBeVisible();
	});
}
