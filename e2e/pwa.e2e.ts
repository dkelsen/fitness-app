import { expect, test, type Page } from '@playwright/test';
import { goOffline } from './offline.js';
import { VERSION_BUILDS } from './global-setup.js';
import { freePort, serve } from './serve.js';
import { waitForServiceWorker } from './service-worker.js';

async function loadedFonts(page: Page) {
	return page.evaluate(async () => {
		await document.fonts.ready;
		return [...document.fonts]
			.filter((font) => font.status === 'loaded')
			.map((font) => font.family.replaceAll('"', ''));
	});
}

test('FitAlly opens offline with its fonts after the first visit', async ({ page, context }) => {
	await page.goto('/');
	await waitForServiceWorker(page);

	await goOffline(context);
	await page.reload();

	await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible();
	await page
		.getByRole('navigation', { name: 'Main' })
		.getByRole('button', { name: /^Exercises/ })
		.click();
	await expect(page.getByRole('link', { name: /^Chest/ })).toBeVisible();
	expect(await loadedFonts(page)).toEqual(
		expect.arrayContaining(['Space Grotesk', 'JetBrains Mono'])
	);

	await page.goto('/settings');
	await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
});

test('a page two levels deep opens from the service worker shell', async ({ page }) => {
	await page.goto('/');
	await waitForServiceWorker(page);

	await page.goto('/exercises/all');

	await expect(page.getByRole('heading', { level: 1, name: 'All Exercises' })).toBeVisible();
});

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

test('a new build takes over on the next launch, without a prompt', async ({ context }) => {
	const port = await freePort();
	const app = `http://localhost:${port}/`;
	const runningVersion = (page: Page) => page.locator('meta[name="version"]');

	let stop = await serve(VERSION_BUILDS.previous, port);
	try {
		const page = await context.newPage();
		await page.goto(app);
		await waitForServiceWorker(page);
		await expect(runningVersion(page)).toHaveAttribute('content', 'e2e-previous');

		await stop();
		stop = await serve(VERSION_BUILDS.next, port);

		await page.reload();
		const newWorker = await page.evaluate(async () => {
			const registration = await navigator.serviceWorker.ready;
			const worker =
				registration.waiting ??
				registration.installing ??
				(await new Promise<ServiceWorker | null>((found) =>
					registration.addEventListener('updatefound', () => found(registration.installing), {
						once: true
					})
				));
			while (worker?.state === 'installing') {
				await new Promise((changed) =>
					worker.addEventListener('statechange', changed, { once: true })
				);
			}
			await registration.update();
			return registration.waiting === worker ? worker?.state : `not waiting: ${worker?.state}`;
		});
		expect(newWorker).toBe('installed');
		await page.reload();
		await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible();
		await expect(runningVersion(page)).toHaveAttribute('content', 'e2e-previous');

		await page.close();
		await expect
			.poll(async () => {
				const relaunched = await context.newPage();
				await relaunched.goto(app);
				await expect(relaunched.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible();
				const version = await runningVersion(relaunched).getAttribute('content');
				await relaunched.close();
				return version;
			})
			.toBe('e2e-next');
	} finally {
		await stop();
	}
});
