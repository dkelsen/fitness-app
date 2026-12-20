import { After, Before } from 'quickpickle';
import { expect, vi } from 'vitest';
import { commands } from 'vitest/browser';
import { cleanup } from 'vitest-browser-svelte';
import '#lib/styles/global.css';
import { resetDeviceStore } from '#lib/device-store.js';
import { resetKeptDrafts } from '#lib/exercises/kept-draft.js';
import { resetRouter } from './fake-router.svelte.js';

vi.mock('$app/state', () => import('./fake-router.svelte.js'));
vi.mock('$app/navigation', () => import('./fake-router.svelte.js'));
vi.mock('#lib/navigation/browser-history.js', () => import('./fake-router.svelte.js'));

const noReducedMotion = document.createElement('style');
noReducedMotion.textContent = ':root:root { --motion-reduced-duration: 0ms; }';
document.head.append(noReducedMotion);

import.meta.glob('/src/**/*.component.steps.ts', { eager: true });

Before('@motion', async () => {
	await commands.emulateMotion('no-preference');
	expect(matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(false);
});

After('@motion', () => commands.emulateMotion('reduce'));

function deleteDeviceDatabase(): Promise<void> {
	return new Promise((resolve, reject) => {
		const deleting = indexedDB.deleteDatabase('fitally');
		deleting.onsuccess = () => resolve();
		deleting.onerror = () =>
			reject(new Error(`Can't delete the fitally database: ${deleting.error}`));
		deleting.onblocked = () =>
			reject(new Error("Can't delete the fitally database: a connection is still open"));
	});
}

Before(async () => {
	await resetDeviceStore();
	await deleteDeviceDatabase();
});

After(async () => {
	cleanup();
	await new Promise((resolve) => setTimeout(resolve));
	resetKeptDrafts();
	await resetRouter();
});

Before('not @component', () => {
	throw new Error('A <rule>.component.feature holds only @component Scenarios.');
});
