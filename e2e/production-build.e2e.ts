// The test switches work only in the end-to-end build (E2E_BUILD=1). A production build
// leaves them out, even when the environment turns them on.
import { expect, test } from '@playwright/test';
import { VERSION_BUILDS } from './global-setup.js';
import { freePort, serve } from './serve.js';

test('a production build has no test-only pages, even with E2E_ROUTES set', async ({ page }) => {
	const port = await freePort();
	const stop = await serve(VERSION_BUILDS.next, port, { E2E_ROUTES: '1' });
	try {
		await page.goto(`http://localhost:${port}/programs/test-deep`);

		await expect(page.getByRole('heading', { level: 1, name: 'Nothing here' })).toBeVisible();
		await expect(page.getByRole('heading', { level: 1, name: 'Deep page' })).toHaveCount(0);
	} finally {
		await stop();
	}
});

test('a production build has no component gallery and no link to it', async ({ page }) => {
	const port = await freePort();
	const stop = await serve(VERSION_BUILDS.next, port);
	try {
		await page.goto(`http://localhost:${port}/dev/components`);
		await expect(page.getByRole('heading', { level: 1, name: 'Nothing here' })).toBeVisible();
		await expect(page.getByRole('heading', { level: 1, name: 'Components' })).toHaveCount(0);

		await page.goto(`http://localhost:${port}/settings`);
		await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
		await expect(page.getByRole('link', { name: 'Dev: component gallery' })).toHaveCount(0);
		await expect(page.getByRole('link', { name: 'Dev: sample data' })).toHaveCount(0);
	} finally {
		await stop();
	}
});
