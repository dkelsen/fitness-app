import { After, Given, Then, When } from 'quickpickle';
import { back } from '#lib/testing/fake-router.svelte.js';
import { expect } from 'vitest';
import { commands, page } from 'vitest/browser';
import {
	account,
	endSignedInSettings,
	openSettings,
	openSignedInSettings,
	pressSignOut,
	type SignedInWorld
} from '#lib/testing/sign-out-screen.js';

type World = SignedInWorld;

Given('the Owner is signed in as {string} on Settings', (world: World, email: string) =>
	openSignedInSettings(world, email)
);

After(() => endSignedInSettings());

When('the Owner presses Sign out', async () => {
	await pressSignOut();
});

Given('the Owner pressed Sign out', async () => {
	await pressSignOut();
});

When('the Owner presses Cancel on the {string} dialog', async (_world: World, name: string) => {
	await page
		.getByRole('alertdialog', { name })
		.getByRole('button', { name: 'Cancel', exact: true })
		.click();
});

When('the Owner goes back', () => back());

Then('the {string} dialog says {string}', async (_world: World, name: string, text: string) => {
	await expect
		.element(page.getByRole('alertdialog', { name }).getByText(text, { exact: true }))
		.toBeVisible();
});

Then('the {string} dialog puts the focus on Cancel', async (_world: World, name: string) => {
	const cancel = page.getByRole('alertdialog', { name }).getByRole('button', { name: 'Cancel' });
	await expect.element(cancel).toHaveFocus();
});

Then('the {string} dialog is closed', async (_world: World, name: string) => {
	await expect.element(page.getByRole('alertdialog', { name })).not.toBeInTheDocument();
});

Then('Settings shows {string}, also when opened again', async (world: World, email: string) => {
	await expect.element(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
	await expect.element(account().getByText(email, { exact: true })).toBeVisible();
	await world.settings.unmount();
	await openSettings(world);
});

Then('no sign-out request went to the server', async () => {
	const paths = await commands.fakeAuthServerRequests();
	if (!paths.includes('/api/auth/get-session'))
		expect(paths, await commands.apiRequestsSeen()).toContain('/api/auth/get-session');
	expect(paths).not.toContain('/api/auth/sign-out');
});

Then('Sign out has the focus', async () => {
	await expect.element(account().getByRole('button', { name: 'Sign out' })).toHaveFocus();
});
