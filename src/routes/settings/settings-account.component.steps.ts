import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { authSession } from '#lib/auth/auth-session.svelte.js';
import SettingsPage from './+page.svelte';

const region = (name: string) => page.getByRole('region', { name });
const signOutDialog = () => page.getByRole('alertdialog', { name: 'Sign out?' });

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

Then(
	'Tab moves the focus to Sign out, then back to Cancel, and Shift+Tab back to Sign out',
	async () => {
		for (const [key, name] of [
			['{Tab}', 'Sign out'],
			['{Tab}', 'Cancel'],
			['{Shift>}{Tab}{/Shift}', 'Sign out']
		]) {
			await userEvent.keyboard(key);
			const button = signOutDialog().getByRole('button', { name, exact: true });
			await expect.element(button).toHaveFocus();
		}
	}
);

const CLOSE: Record<string, () => Promise<void>> = {
	Esc: () => userEvent.keyboard('{Escape}'),
	'a tap on the scrim': () =>
		page.getByRole('button', { name: 'Close', exact: true }).click({ position: { x: 10, y: 10 } })
};

When(
	/^the Owner closes the dialog with (Esc|a tap on the scrim)$/,
	(_world: unknown, way: string) => CLOSE[way]()
);
