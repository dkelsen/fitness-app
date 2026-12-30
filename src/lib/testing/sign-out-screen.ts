import { expect, vi } from 'vitest';
import { commands, page } from 'vitest/browser';
import { render, type RenderResult } from 'vitest-browser-svelte';
import SettingsPage from '../../routes/settings/+page.svelte';
import { authSession, refreshAuthSession } from '../auth/auth-session.svelte.js';

export interface SignedInWorld {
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
export const account = () => page.getByRole('region', { name: 'Account & sync' });

export async function openSettings(world: SignedInWorld) {
	world.settings = await render(SettingsPage);
	await expect.element(account().getByText(world.email, { exact: true })).toBeVisible();
}

export async function pressSignOut() {
	await account().getByRole('button', { name: 'Sign out' }).click();
	await expect.element(signOutDialog()).toBeVisible();
}

export const dialogButton = (name: string, label: string) =>
	page.getByRole('alertdialog', { name }).getByRole('button', { name: label, exact: true });

export async function openSignedInSettings(world: SignedInWorld, email: string) {
	world.email = email;
	stubbed = true;
	vi.stubGlobal('localStorage', memoryStorage());
	await commands.startFakeAuthServer(email);
	await refreshAuthSession();
	const got = authSession.email;
	if (got !== email) expect(got, await commands.apiRequestsSeen()).toBe(email);
	await openSettings(world);
}

export async function endSignedInSettings() {
	if (!stubbed) return;
	stubbed = false;
	vi.unstubAllGlobals();
	await commands.stopFakeAuthServer();
}
