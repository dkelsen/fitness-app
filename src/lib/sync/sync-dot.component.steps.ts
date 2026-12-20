import { After, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { commands, page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { authSession } from '#lib/auth/auth-session.svelte.js';
import NavBar from '#lib/components/NavBar.svelte';
import { deviceExercises, deviceStore, type SyncStatus } from '#lib/device-store.js';
import { destinations } from '#lib/navigation/destinations.js';
import { back, navigations, resetRouter } from '#lib/testing/fake-router.svelte.js';
import SettingsPage from '../../routes/settings/+page.svelte';

const DOT = "Changes can't sync";
const nav = () => page.getByRole('navigation', { name: 'Main' });

let fakeAuthServerRunning = false;

async function serverSaysSignedOut() {
	fakeAuthServerRunning = true;
	await commands.startFakeAuthServer(null);
}

After(async () => {
	if (!fakeAuthServerRunning) return;
	fakeAuthServerRunning = false;
	await commands.stopFakeAuthServer();
});

async function statusReaches(reached: (status: SyncStatus) => boolean) {
	const store = await deviceStore();
	await new Promise<void>((resolve) => {
		const stop = store.status.subscribe((status) => {
			if (!reached(status)) return;
			queueMicrotask(() => stop());
			resolve();
		});
	});
}

Given(
	'the Owner is signed out, and adds the Exercise {string}',
	async (_world: unknown, name: string) => {
		expect(authSession.signedIn).toBe(false);
		await serverSaysSignedOut();
		const added = await (
			await deviceExercises()
		).add({
			name: `${name} ${crypto.randomUUID().slice(0, 8)}`,
			primaryMuscle: 'abs',
			secondaryMuscles: [],
			timed: false
		});
		expect(added.ok).toBe(true);
		await statusReaches((status) => status.waiting > 0);
	}
);

When('the Owner is on the {word} page', async (_world: unknown, label: string) => {
	const destination = destinations.find((destination) => destination.label === label)!;
	await resetRouter(destination.href);
	await render(NavBar);
	if (label === 'Settings') await render(SettingsPage);
});

Then('the navigation bar names Settings {string}', async (_world: unknown, name: string) => {
	await expect.element(nav().getByRole('button', { name: /^Settings/ })).toHaveAccessibleName(name);
});

Then("no other destination in the navigation bar says changes can't sync", async () => {
	await expect.element(nav()).toBeVisible();
	expect(
		nav()
			.getByRole('button', { name: /changes can't sync/ })
			.elements()
	).toHaveLength(1);
});

Then('the line that counts the changes waiting shows the dot', async () => {
	const line = page
		.getByRole('region', { name: 'Account & sync' })
		.getByText(/^[\d,]+ changes? waiting$/);
	await expect.element(line.getByRole('img', { name: DOT })).toBeVisible();
});

Then('the page shows {int} dot', async (_world: unknown, count: number) => {
	await expect.element(page.getByRole('img', { name: DOT }).first()).toBeVisible();
	expect(page.getByRole('img', { name: DOT }).elements()).toHaveLength(count);
});

Then(
	'pressing Settings goes to the Settings page, where the navigation bar names it {string}',
	async (_world: unknown, name: string) => {
		await nav()
			.getByRole('button', { name: /^Settings/ })
			.click();
		expect(navigations.at(-1)).toBe(destinations.find((d) => d.label === 'Settings')!.href);
		await expect
			.element(nav().getByRole('button', { name: /^Settings/ }))
			.toHaveAccessibleName(name);
	}
);

Then('going back names it {string} again', async (_world: unknown, name: string) => {
	await back();
	await expect.element(nav().getByRole('button', { name: /^Settings/ })).toHaveAccessibleName(name);
});

Given('the Owner is signed out, and no change waits on this Device', async () => {
	expect(authSession.signedIn).toBe(false);
	await serverSaysSignedOut();
	await statusReaches((status) => status.state === 'sign-in');
});

Then("no destination in the navigation bar says changes can't sync", async () => {
	await expect.element(nav()).toBeVisible();
	expect(
		nav()
			.getByRole('button', { name: /changes can't sync/ })
			.elements()
	).toHaveLength(0);
});
