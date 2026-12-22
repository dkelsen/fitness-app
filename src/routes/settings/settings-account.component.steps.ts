import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { authSession } from '#lib/auth/auth-session.svelte.js';
import SettingsPage from './+page.svelte';
import { colorOf } from '#lib/testing/measure.js';

const RED = 'rgb(255, 93, 93)';

const region = (name: string) => page.getByRole('region', { name });
const signOutOnSettings = () =>
	region('Account & sync').getByRole('button', { name: 'Sign out', exact: true });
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
	'the group titles {string} and {string} have the accent colour and the font of a list section header',
	async (_world: unknown, ...names: string[]) => {
		const look = (element: Element) => {
			const style = getComputedStyle(element);
			return [style.color, style.font, style.letterSpacing, style.textTransform].join(' | ');
		};
		const header = document.createElement('p');
		header.className = 'label sec';
		header.style.color = 'var(--accent)';
		document.body.append(header);
		const expected = look(header);
		header.remove();
		for (const name of names) {
			const title = page.getByRole('heading', { level: 2, name, exact: true });
			await expect.element(title).toBeVisible();
			expect(look(title.element()), name).toBe(expected);
		}
	}
);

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
