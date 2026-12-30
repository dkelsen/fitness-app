import { expect, it, onTestFinished } from 'vitest';
import { page } from 'vitest/browser';
import { WCAG_MIN_TEXT_CONTRAST, wcagTextContrastOnBackground } from '../testing/contrast.js';
import { colorOf, colorOfToken } from '../testing/measure.js';
import {
	dialogButton,
	endSignedInSettings,
	openSignedInSettings,
	pressSignOut,
	type SignedInWorld
} from '../testing/sign-out-screen.js';

async function askedToSignOut() {
	onTestFinished(endSignedInSettings);
	await openSignedInSettings({} as SignedInWorld, 'owner@example.com');
	await pressSignOut();
}

it('The sign-out dialog says the data stays, takes focus, and has buttons 48 px tall', async () => {
	await askedToSignOut();

	const text = 'Your data stays on this Device. It stops syncing until you sign in again.';
	await expect
		.element(page.getByRole('alertdialog', { name: 'Sign out?' }).getByText(text, { exact: true }))
		.toBeVisible();
	await expect.element(dialogButton('Sign out?', 'Cancel')).toHaveFocus();
	for (const label of ['Cancel', 'Sign out']) {
		const button = dialogButton('Sign out?', label);
		await expect.element(button).toBeVisible();
		expect(button.element().getBoundingClientRect().height).toBeGreaterThanOrEqual(48);
	}
});

it('In the sign-out dialog, Cancel is a muted grey text button and Sign out stays accent, both readable', async () => {
	await askedToSignOut();

	await expect.element(dialogButton('Sign out?', 'Cancel')).toBeVisible();
	expect(colorOf(dialogButton('Sign out?', 'Cancel').element())).toBe(colorOfToken('--muted'));
	expect(colorOf(dialogButton('Sign out?', 'Sign out').element())).toBe(colorOfToken('--accent'));
	for (const label of ['Cancel', 'Sign out']) {
		await expect.element(dialogButton('Sign out?', label)).toBeVisible();
		expect(
			wcagTextContrastOnBackground(dialogButton('Sign out?', label).element()),
			label
		).toBeGreaterThanOrEqual(WCAG_MIN_TEXT_CONTRAST);
	}
});
