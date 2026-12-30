import { expect, it, onTestFinished } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { authSession } from '#lib/auth/auth-session.svelte.js';
import { colorOf } from '#lib/testing/measure.js';
import {
	account,
	dialogButton,
	endSignedInSettings,
	openSignedInSettings,
	pressSignOut,
	type SignedInWorld
} from '#lib/testing/sign-out-screen.js';
import SettingsPage from './+page.svelte';

const RED = 'rgb(255, 93, 93)';

const look = (element: Element) => {
	const style = getComputedStyle(element);
	return [style.color, style.font, style.letterSpacing, style.textTransform].join(' | ');
};

it('The group titles on Settings look like the section headers of a list', async () => {
	expect(authSession.signedIn).toBe(false);
	await render(SettingsPage);

	const header = document.createElement('p');
	header.className = 'label sec';
	header.style.color = 'var(--accent)';
	document.body.append(header);
	const expected = look(header);
	header.remove();
	for (const name of ['Account & sync', 'About']) {
		const title = page.getByRole('heading', { level: 2, name, exact: true });
		await expect.element(title).toBeVisible();
		expect(look(title.element()), name).toBe(expected);
	}
});

it('Sign out is not red, on Settings or in its dialog', async () => {
	onTestFinished(endSignedInSettings);
	await openSignedInSettings({} as SignedInWorld, 'owner@example.com');
	const onSettings = account().getByRole('button', { name: 'Sign out', exact: true });
	await expect.element(onSettings).toBeVisible();
	expect(colorOf(onSettings.element())).not.toBe(RED);

	await pressSignOut();

	const confirm = dialogButton('Sign out?', 'Sign out');
	await expect.element(confirm).toBeVisible();
	expect(colorOf(confirm.element())).not.toBe(RED);
});
