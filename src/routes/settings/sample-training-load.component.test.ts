import { afterEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { deviceTraining } from '#lib/device-store.js';
import Settings from './+page.svelte';

afterEach(() => {
	vi.restoreAllMocks();
});

function serverSaysStaging() {
	const real = window.fetch.bind(window);
	vi.spyOn(window, 'fetch').mockImplementation(async (input, init) =>
		String(input instanceof Request ? input.url : input).endsWith('/api/health')
			? Response.json({ status: 'ok', staging: true })
			: real(input, init)
	);
}

it('says that the sample training is already loaded when a load writes nothing', async () => {
	serverSaysStaging();
	await (await deviceTraining()).loadSample();
	await render(Settings);

	await page.getByRole('button', { name: 'Load sample training' }).click();

	const message = page.getByRole('status');
	await expect
		.element(message.getByText('Sample training is already loaded', { exact: true }).first())
		.toBeInTheDocument();
});
