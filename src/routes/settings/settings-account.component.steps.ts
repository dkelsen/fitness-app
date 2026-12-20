import { After, Given, Then, When } from 'quickpickle';
import type { Component } from 'svelte';
import { expect } from 'vitest';
import { commands, userEvent } from 'vitest/browser';
import { render, type RenderResult } from 'vitest-browser-svelte';
import { authSession, refreshAuthSession, signOut } from '#lib/auth/auth-session.svelte.js';
import { page as router, resetRouter } from '#lib/testing/fake-router.svelte.js';
import SettingsPage from './+page.svelte';

const RED = 'rgb(255, 93, 93)';

interface World {
	screen: RenderResult<Component>;
	signedIn?: boolean;
}

const AUTH_SERVER = ['**/api/auth/get-session*', '**/api/auth/sign-out*'];

async function fakeAuthServer(email: string) {
	await commands.answerRequests(AUTH_SERVER[0], {
		session: { id: 'session' },
		user: { id: 'owner', email }
	});
	await commands.answerRequests(AUTH_SERVER[1], { success: true });
}

After(async (world: World) => {
	if (!world.signedIn) return;
	await signOut();
	for (const url of AUTH_SERVER) await commands.stopAnswering(url);
	expect(authSession.signedIn).toBe(false);
});

Given('the Owner is signed out', () => {
	expect(authSession.signedIn).toBe(false);
});

Given('the Owner is signed in as {string}', async (world: World, email: string) => {
	world.signedIn = true;
	await fakeAuthServer(email);
	await refreshAuthSession();
	expect(authSession.email).toBe(email);
});

When('the Owner opens Settings', async (world: World) => {
	await resetRouter('/settings');
	world.screen = await render(SettingsPage);
});

const account = (world: World) => world.screen.getByRole('region', { name: 'Account & sync' });
const signOutOnSettings = (world: World) =>
	account(world).getByRole('button', { name: 'Sign out' });
const dialog = (world: World, name: string) => world.screen.getByRole('alertdialog', { name });
const colorOf = (element: Element) => getComputedStyle(element).color;

Then(
	'{string} shows {string}, {string} and {string}',
	async (world: World, region: string, ...texts: string[]) => {
		for (const text of texts) {
			await expect
				.element(
					world.screen.getByRole('region', { name: region }).getByText(text, { exact: true })
				)
				.toBeVisible();
		}
	}
);

Then('{string} offers {string}', async (world: World, region: string, name: string) => {
	await expect
		.element(world.screen.getByRole('region', { name: region }).getByRole('button', { name }))
		.toBeVisible();
});

Then('Sign out on Settings is not red', async (world: World) => {
	await expect.element(signOutOnSettings(world)).toBeVisible();
	expect(colorOf(signOutOnSettings(world).element())).not.toBe(RED);
});

When('the Owner presses Sign out on Settings', async (world: World) => {
	await signOutOnSettings(world).click();
});

Then('Sign out in the {string} dialog is not red', async (world: World, name: string) => {
	const confirm = dialog(world, name).getByRole('button', { name: 'Sign out' });
	await expect.element(confirm).toBeVisible();
	expect(colorOf(confirm.element())).not.toBe(RED);
});

Then(
	'the {string} dialog has the focus and says {string}',
	async (world: World, name: string, text: string) => {
		await expect.element(dialog(world, name)).toHaveFocus();
		expect(dialog(world, name).element().textContent).toContain(text);
	}
);

Then('Tab moves the focus to Cancel, then Sign out, then back to Cancel', async (world: World) => {
	const signOutDialog = dialog(world, 'Sign out?');
	for (const name of ['Cancel', 'Sign out', 'Cancel']) {
		await userEvent.keyboard('{Tab}');
		await expect.element(signOutDialog.getByRole('button', { name })).toHaveFocus();
	}
});

Given('the Owner has opened the {string} dialog', async (world: World, name: string) => {
	await signOutOnSettings(world).click();
	await expect.element(dialog(world, name)).toHaveFocus();
});

const CLOSE: Record<string, (world: World) => Promise<void>> = {
	Esc: () => userEvent.keyboard('{Escape}'),
	'a tap on the scrim': (world) =>
		world.screen
			.getByRole('button', { name: 'Close', exact: true })
			.click({ position: { x: 10, y: 10 } }),
	Back: () => Promise.resolve(history.back())
};

When(
	/^the Owner closes the dialog with (Esc|a tap on the scrim|Back)$/,
	async (world: World, way: string) => {
		await CLOSE[way](world);
	}
);

Then('the {string} dialog is closed', async (world: World, name: string) => {
	await expect.element(dialog(world, name)).not.toBeInTheDocument();
});

Then('Settings still shows Sign out, and it has the focus', async (world: World) => {
	expect(router.url.pathname).toBe('/settings');
	await expect.element(signOutOnSettings(world)).toHaveFocus();
});
