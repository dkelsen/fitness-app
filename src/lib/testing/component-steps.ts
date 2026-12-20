import { After, Before } from 'quickpickle';
import { vi } from 'vitest';
import { cleanup } from 'vitest-browser-svelte';
import '#lib/styles/global.css';
import { resetDeviceStore } from '#lib/device-store.js';
import { resetRouter } from './fake-router.svelte.js';

vi.mock('$app/state', () => import('./fake-router.svelte.js'));
vi.mock('$app/navigation', () => import('./fake-router.svelte.js'));

import.meta.glob('/src/**/*.component.steps.ts', { eager: true });

Before(() => resetRouter());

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
});

Before('not @component', () => {
	throw new Error('A <rule>.component.feature holds only @component Scenarios.');
});
