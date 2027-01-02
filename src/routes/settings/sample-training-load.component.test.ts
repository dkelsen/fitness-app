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

const messageText = () => page.getByRole('status').element().textContent;

it('says that the sample training is loaded after a first load', async () => {
	serverSaysStaging();
	await render(Settings);

	await page.getByRole('button', { name: 'Load sample training' }).click();

	await expect.poll(messageText, { timeout: 10_000 }).toContain('Sample training loaded');
});

it('ignores a second tap while the sample training loads', async () => {
	serverSaysStaging();
	await render(Settings);
	const load = page.getByRole('button', { name: 'Load sample training' });
	await expect.element(load).toBeVisible();
	const button = load.element() as HTMLButtonElement;

	button.click();
	await new Promise((done) => setTimeout(done, 120));
	button.click();

	await expect.poll(messageText, { timeout: 10_000 }).toContain('Sample training');
	await new Promise((done) => setTimeout(done, 500));
	expect(messageText()).toContain('Sample training loaded');
});
