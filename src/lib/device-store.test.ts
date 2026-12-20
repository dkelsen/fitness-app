import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { get } from 'svelte/store';
import { afterEach, expect, it, vi } from 'vitest';
import type { SyncingStore } from './sync/auto-sync.js';

const ORIGIN = 'http://fitally.test';

let opened: SyncingStore | undefined;

afterEach(() => {
	opened?.close();
	opened = undefined;
	vi.unstubAllGlobals();
	vi.unstubAllEnvs();
});

async function launch(signedInAs: string | null) {
	const items = new Map<string, string>();
	if (signedInAs) items.set('fitally.session.email', signedInAs);
	const paths: string[] = [];
	const window = new EventTarget();
	vi.stubEnv('BETTER_AUTH_URL', ORIGIN);
	vi.stubGlobal('localStorage', {
		getItem: (key: string) => items.get(key) ?? null,
		setItem: (key: string, value: string) => void items.set(key, value),
		removeItem: (key: string) => void items.delete(key)
	});
	vi.stubGlobal('indexedDB', new IDBFactory());
	vi.stubGlobal('IDBKeyRange', IDBKeyRange);
	vi.stubGlobal('window', window);
	vi.stubGlobal('document', Object.assign(new EventTarget(), { visibilityState: 'visible' }));
	vi.stubGlobal('fetch', (url: string | URL | Request) => {
		paths.push(new URL(url instanceof Request ? url.url : url, ORIGIN).pathname);
		return Promise.resolve(new Response(null, { status: 401 }));
	});
	vi.resetModules();
	const { deviceStore } = await import('./device-store.js');
	opened = await deviceStore();
	return { store: opened, window, syncs: () => paths.filter((path) => path === '/api/sync') };
}

it('signed out, the app sends no sync, even when the connection returns', async () => {
	const { store, window, syncs } = await launch(null);

	window.dispatchEvent(new Event('online'));
	await store.sync();

	expect(syncs()).toEqual([]);
	expect(get(store.syncState)).toBe('sign-in');
});

it('signed in, the app sends a sync', async () => {
	const { store, syncs } = await launch('owner@example.com');

	await store.sync();

	expect(syncs().length).toBeGreaterThan(0);
});
