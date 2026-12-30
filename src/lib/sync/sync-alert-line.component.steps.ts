import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import SignedOut from '../../routes/settings/SignedOut.svelte';
import type { SyncStatus } from './auto-sync.js';

interface World {
	status: SyncStatus;
	screen: RenderResult<typeof SignedOut>;
}

const DOT = "Changes can't sync";

Given(/^the Owner is signed out, with (\d+) changes? waiting$/, (world: World, waiting: string) => {
	world.status = { state: 'sign-in', waiting: Number(waiting), lastSyncedAt: undefined };
});

When('the Owner reads Account & sync', async (world: World) => {
	world.screen = await render(SignedOut, { status: world.status });
});

Then('Account & sync says {string}', async (world: World, line: string) => {
	await expect.element(world.screen.getByText(line, { exact: true })).toBeVisible();
});

Then(
	"Account & sync warns that changes can't sync, saying {string} and {string}",
	async (world: World, line: string, note: string) => {
		const label = world.screen.getByText(line, { exact: true });
		await expect.element(label).toBeVisible();
		await expect.element(label.getByRole('img', { name: DOT })).toBeVisible();
		expect(label.element().parentElement?.textContent).toContain(note);
		await expect.element(world.screen.getByText(note, { exact: true })).toBeVisible();
	}
);

Then(
	'Account & sync does not say {string} or {string}',
	async (world: World, ...lines: string[]) => {
		await expect.element(world.screen.getByText('Not signed in', { exact: true })).toBeVisible();
		for (const line of lines) expect(world.screen.container.textContent).not.toContain(line);
	}
);

Then("Account & sync gives no warning that changes can't sync", (world: World) => {
	expect(world.screen.getByRole('img', { name: DOT }).elements()).toHaveLength(0);
});
