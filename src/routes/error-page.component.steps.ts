import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { page } from 'vitest/browser';
import { openAppFromElsewhere, page as router, reloads } from '#lib/testing/fake-router.svelte.js';
import {
	errorButton,
	errorTitle,
	openError,
	showErrorPage
} from '#lib/testing/error-page-screen.js';

When('the Owner opens a page that ends in error {int}', (_world: unknown, status: number) =>
	openError(status)
);

Given('the Owner is on a page that ended in error {int}', (_world: unknown, status: number) =>
	openError(status)
);

Then('the page names the problem {string}', async (_world: unknown, name: string) => {
	await expect.element(errorTitle(name)).toBeVisible();
});

Then('the page offers {string} and {string}', async (_world: unknown, ...names: string[]) => {
	for (const name of names) await expect.element(errorButton(name)).toBeVisible();
});

Then(
	'the page offers {string} and not {string}',
	async (_world: unknown, offered: string, missing: string) => {
		await expect.element(errorButton(offered)).toBeVisible();
		expect(errorButton(missing).elements()).toHaveLength(0);
	}
);

Then('the page does not show {string}', async (_world: unknown, name: string) => {
	await expect.element(page.getByRole('main')).toBeVisible();
	expect(errorTitle(name).elements()).toHaveLength(0);
});

When('the Owner tries again', async () => {
	await errorButton('Try again').click();
});

Then('the browser loads the same page again', () => {
	expect(reloads.map((url) => new URL(url).pathname)).toEqual(['/programs/no-such-program']);
});

Given(
	'the Owner came from elsewhere and opened the app at {string}, which ends in error {int}',
	async (_world: unknown, path: string, status: number) => {
		await openAppFromElsewhere(path);
		await showErrorPage(status);
	}
);

When('the Owner chooses to go Home', async () => {
	await errorButton('Go to Home').click();
	await expect.poll(() => router.url.pathname).toBe('/');
});
