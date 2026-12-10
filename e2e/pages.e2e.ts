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

const emptyCards = [
	{
		path: '/programs',
		title: 'No Programs yet',
		text: 'A Program is your plan: its Workout Days, Exercises and Prescriptions.'
	},
	{
		path: '/exercises',
		title: 'No Exercises yet',
		text: 'The Exercise library arrives with its starter set of Exercises.'
	},
	{
		path: '/history',
		title: 'No Workout Sessions yet',
		text: 'Every Lifting, Free Lifting and Cardio Session you log lands here.'
	}
];

for (const { path, title, text } of emptyCards) {
	test(`${path} shows its empty card`, async ({ page }) => {
		await page.goto(path);

		const main = page.getByRole('main');
		await expect(main.getByText(title, { exact: true })).toBeVisible();
		await expect(main.getByText(text, { exact: true })).toBeVisible();
	});
}
