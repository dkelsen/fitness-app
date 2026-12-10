import { expect, test, type Page } from '@playwright/test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { VERSION_BUILDS } from './global-setup.js';

async function freePort() {
	const server = createServer().listen(0);
	await once(server, 'listening');
	const { port } = server.address() as { port: number };
	server.close();
	await once(server, 'close');
	return port;
}

/** Runs one build of FitAlly on the given port, as the main webServer does. */
async function serve(dir: string, port: number) {
	const child = spawn('node', [dir], { env: { ...process.env, PORT: String(port) } });
	await expect
		.poll(() =>
			fetch(`http://localhost:${port}/api/health`).then(
				(r) => r.ok,
				() => false
			)
		)
		.toBe(true);
	return async function stop() {
		if (child.exitCode !== null || child.signalCode !== null) return;
		child.kill();
		await once(child, 'exit');
	};
}

/** Waits until the service worker is active and controls the page. */
async function waitForServiceWorker(page: Page) {
	await page.waitForFunction(async () => {
		const registration = await navigator.serviceWorker.ready;
		return !!navigator.serviceWorker.controller && registration.active?.state === 'activated';
	});
}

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

	await context.setOffline(true);
	await page.reload();

	await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();
	expect(await loadedFonts(page)).toEqual(
		expect.arrayContaining(['Space Grotesk', 'JetBrains Mono'])
	);

	// A page never visited before opens too.
	await page.goto('/settings');
	await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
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

test('a new build takes over on the next launch, without a prompt', async ({ context }) => {
	// Both builds run on the same origin, one after the other, like a deploy.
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

		// The browser checks for a new version on each navigation. It downloads in the
		// background and waits, so the open app keeps the old version, even across a reload.
		await page.reload();
		await page.waitForFunction(async () => {
			const registration = await navigator.serviceWorker.ready;
			return registration.waiting?.state === 'installed';
		});
		// Give a version that wrongly takes over at once (skipWaiting) the time to do so.
		// Chromium can take over a second for that.
		await page.waitForTimeout(2000);
		await page.reload();
		await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();
		await expect(runningVersion(page)).toHaveAttribute('content', 'e2e-previous');

		// Close the app and launch it again: the new version runs. The browser lets the new
		// version take over a moment after the last window closes, not at once, so a launch
		// right after the close can still get the old one. Launch until the new one shows.
		await page.close();
		await expect
			.poll(async () => {
				const relaunched = await context.newPage();
				await relaunched.goto(app);
				await expect(relaunched.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();
				const version = await runningVersion(relaunched).getAttribute('content');
				await relaunched.close();
				return version;
			})
			.toBe('e2e-next');
	} finally {
		await stop();
	}
});
