import { After, Given, Then } from 'quickpickle';
import { expect, vi } from 'vitest';
import { page } from 'vitest/browser';

interface World {
	answered?: boolean;
}

function serverSays(world: World, health: object) {
	const real = window.fetch.bind(window);
	vi.spyOn(window, 'fetch').mockImplementation(async (input, init) => {
		if (!String(input instanceof Request ? input.url : input).endsWith('/api/health'))
			return real(input, init);
		world.answered = true;
		return Response.json({ status: 'ok', version: 'test-version', ...health });
	});
}

After('@component', () => {
	vi.restoreAllMocks();
	return Promise.resolve();
});

Given('the app runs on staging', (world: World) => serverSays(world, { staging: true }));

Given('the app runs on production', (world: World) => serverSays(world, {}));

Then('the page offers {string}', async (_world: World, name: string) => {
	await expect.element(page.getByRole('button', { name, exact: true })).toBeVisible();
});

Then('the page does not offer {string}', async (world: World, name: string) => {
	await vi.waitUntil(() => world.answered);
	await new Promise((done) => setTimeout(done, 100));
	await expect.element(page.getByRole('button', { name, exact: true })).not.toBeInTheDocument();
});
