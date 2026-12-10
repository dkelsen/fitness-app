import { expect, test } from '@playwright/test';

type ManifestIcon = { src: string; sizes: string; type: string; purpose?: string };

test('FitAlly links a valid web app manifest with its icons', async ({ page, request }) => {
	await page.goto('/');

	const href = await page.locator('link[rel="manifest"]').getAttribute('href');
	expect(href).toBeTruthy();
	const manifestUrl = new URL(href!, page.url());
	const response = await request.get(manifestUrl.href);
	expect(response.ok()).toBe(true);
	expect(response.headers()['content-type']).toContain('application/manifest+json');

	const manifest = (await response.json()) as Record<string, unknown> & { icons: ManifestIcon[] };
	expect(manifest).toMatchObject({
		name: 'FitAlly',
		short_name: 'FitAlly',
		start_url: '/',
		display: 'standalone',
		orientation: 'portrait',
		background_color: '#0E0F11',
		theme_color: '#0E0F11'
	});
	await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#0E0F11');

	const icons = manifest.icons;
	const purposes = (icon: ManifestIcon) => (icon.purpose ?? 'any').split(' ');
	for (const size of ['192x192', '512x512']) {
		expect(icons.some((i) => i.sizes === size && purposes(i).includes('any'))).toBe(true);
	}
	expect(icons.some((i) => purposes(i).includes('maskable'))).toBe(true);

	// Each icon is a real PNG of the size the manifest claims.
	for (const icon of icons) {
		const url = new URL(icon.src, manifestUrl).href;
		const iconResponse = await request.get(url);
		expect(iconResponse.ok(), url).toBe(true);
		expect(iconResponse.headers()['content-type']).toBe(icon.type);
		const size = await page.evaluate(async (src) => {
			const image = new Image();
			image.src = src;
			await image.decode();
			return `${image.naturalWidth}x${image.naturalHeight}`;
		}, url);
		expect(size, url).toBe(icon.sizes);
	}
});
