import { After, Given, Then, When } from 'quickpickle';
import { back } from '#lib/testing/fake-router.svelte.js';
import { expect, vi } from 'vitest';
import { commands, page } from 'vitest/browser';
import { render, type RenderResult } from 'vitest-browser-svelte';
import SettingsPage from '../../routes/settings/+page.svelte';
import { WCAG_MIN_TEXT_CONTRAST, wcagTextContrastOnBackground } from '#lib/testing/contrast.js';
import { colorOf } from '#lib/testing/measure.js';
import { authSession, refreshAuthSession } from './auth-session.svelte.js';

interface World {
	email: string;
	settings: RenderResult<typeof SettingsPage>;
}

let stubbed = false;

function memoryStorage(): Storage {
	const items = new Map<string, string>();
	return {
		get length() {
			return items.size;
		},
		clear: () => items.clear(),
		getItem: (key) => items.get(key) ?? null,
		key: (index) => [...items.keys()][index] ?? null,
		removeItem: (key) => void items.delete(key),
		setItem: (key, value) => void items.set(key, value)
	};
}

const signOutDialog = () => page.getByRole('alertdialog', { name: 'Sign out?' });
const account = () => page.getByRole('region', { name: 'Account & sync' });

async function openSettings(world: World) {
	world.settings = await render(SettingsPage);
	await expect.element(account().getByText(world.email, { exact: true })).toBeVisible();
}

async function pressSignOut() {
	await account().getByRole('button', { name: 'Sign out' }).click();
	await expect.element(signOutDialog()).toBeVisible();
}

Given('the Owner is signed in as {string} on Settings', async (world: World, email: string) => {
	world.email = email;
	stubbed = true;
	vi.stubGlobal('localStorage', memoryStorage());
	await commands.startFakeAuthServer(email);
	await refreshAuthSession();
	const got = authSession.email;
	if (got !== email) expect(got, await commands.apiRequestsSeen()).toBe(email);
	await openSettings(world);
});

After(async () => {
	if (!stubbed) return;
	stubbed = false;
	vi.unstubAllGlobals();
	await commands.stopFakeAuthServer();
});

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

Then(
	'the Cancel and Sign out buttons of the {string} dialog are at least {int} px tall',
	async (_world: World, name: string, height: number) => {
		for (const label of ['Cancel', 'Sign out']) {
			const button = page.getByRole('alertdialog', { name }).getByRole('button', {
				name: label,
				exact: true
			});
			await expect.element(button).toBeVisible();
			expect(button.element().getBoundingClientRect().height).toBeGreaterThanOrEqual(height);
		}
	}
);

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

const tokenColour = (token: string) => {
	const probe = document.createElement('span');
	probe.style.color = `var(${token})`;
	document.body.append(probe);
	const colour = colorOf(probe);
	probe.remove();
	return colour;
};

const dialogButton = (name: string, label: string) =>
	page.getByRole('alertdialog', { name }).getByRole('button', { name: label, exact: true });

Then(
	'Cancel in the {string} dialog is muted and Sign out is accent',
	async (_world: World, name: string) => {
		await expect.element(dialogButton(name, 'Cancel')).toBeVisible();
		expect(colorOf(dialogButton(name, 'Cancel').element())).toBe(tokenColour('--muted'));
		expect(colorOf(dialogButton(name, 'Sign out').element())).toBe(tokenColour('--accent'));
	}
);

Then(
	'Cancel and Sign out in the {string} dialog each have a text contrast of at least 4.5:1',
	async (_world: World, name: string) => {
		for (const label of ['Cancel', 'Sign out']) {
			await expect.element(dialogButton(name, label)).toBeVisible();
			expect(
				wcagTextContrastOnBackground(dialogButton(name, label).element()),
				label
			).toBeGreaterThanOrEqual(WCAG_MIN_TEXT_CONTRAST);
		}
	}
);
