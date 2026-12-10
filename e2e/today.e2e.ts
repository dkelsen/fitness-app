import { expect, test } from '@playwright/test';

test('Today opens with the dark look and self-hosted fonts', async ({ page, baseURL }) => {
	const requests: string[] = [];
	page.on('request', (request) => requests.push(request.url()));

	await page.goto('/');

	await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible();
	await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(14, 15, 17)');
	await expect(page.locator('body')).toHaveCSS('color', 'rgb(237, 237, 237)');

	const fonts = await page.evaluate(async () => {
		await document.fonts.ready;
		return [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family);
	});
	expect(fonts.map((family) => family.replaceAll('"', ''))).toEqual(
		expect.arrayContaining(['Space Grotesk', 'JetBrains Mono'])
	);

	const appOrigin = new URL(baseURL!).origin;
	const elsewhere = requests.filter(
		(url) => url.startsWith('http') && new URL(url).origin !== appOrigin
	);
	expect(elsewhere).toEqual([]);
});
