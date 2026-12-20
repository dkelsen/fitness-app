import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { authSession } from '#lib/auth/auth-session.svelte.js';
import SettingsPage from './+page.svelte';

const RED = 'rgb(255, 93, 93)';

const region = (name: string) => page.getByRole('region', { name });
const signOutOnSettings = () =>
	region('Account & sync').getByRole('button', { name: 'Sign out', exact: true });
const signOutDialog = () => page.getByRole('alertdialog', { name: 'Sign out?' });
const colorOf = (element: Element) => getComputedStyle(element).color;

Given('the Owner is signed out', () => {
	expect(authSession.signedIn).toBe(false);
});

When('the Owner opens Settings', async () => {
	await render(SettingsPage);
});

Then(
	'{string} shows {string}, {string} and {string}',
	async (_world: unknown, name: string, ...texts: string[]) => {
		for (const text of texts) {
			await expect.element(region(name).getByText(text, { exact: true })).toBeVisible();
		}
	}
);

Then('{string} offers {string}', async (_world: unknown, name: string, button: string) => {
	await expect.element(region(name).getByRole('button', { name: button })).toBeVisible();
});

Given('Sign out on Settings is not red', async () => {
	await expect.element(signOutOnSettings()).toBeVisible();
	expect(colorOf(signOutOnSettings().element())).not.toBe(RED);
});

Then('Sign out in the {string} dialog is not red', async (_world: unknown, name: string) => {
	const confirm = page
		.getByRole('alertdialog', { name })
		.getByRole('button', { name: 'Sign out', exact: true });
	await expect.element(confirm).toBeVisible();
	expect(colorOf(confirm.element())).not.toBe(RED);
});

Then('Tab moves the focus to Cancel, then Sign out, then back to Cancel', async () => {
	for (const name of ['Cancel', 'Sign out', 'Cancel']) {
		await userEvent.keyboard('{Tab}');
		await expect.element(signOutDialog().getByRole('button', { name, exact: true })).toHaveFocus();
	}
});

const CLOSE: Record<string, () => Promise<void>> = {
	Esc: () => userEvent.keyboard('{Escape}'),
	'a tap on the scrim': () =>
		page.getByRole('button', { name: 'Close', exact: true }).click({ position: { x: 10, y: 10 } })
};

When(
	/^the Owner closes the dialog with (Esc|a tap on the scrim)$/,
	(_world: unknown, way: string) => CLOSE[way]()
);
