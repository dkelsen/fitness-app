import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { get } from 'svelte/store';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeTimers, type FakeTimers } from '../testing/fake-timers.js';
import { fakePage, fakeServer } from '../testing/fake-sync-server.js';
import { autoSync, type SyncingStore } from './auto-sync.js';
import { openStore } from './store.js';
import { newId } from './uuid.js';

const note = { name: 'note', fields: ['text'] };
const MINUTE = 60_000;

let device: SyncingStore | undefined;

afterEach(() => {
	device?.close();
	device = undefined;
});

async function start(options: { signedIn?: () => boolean } = {}) {
	const server = fakeServer();
	const timers: FakeTimers = fakeTimers();
	const page = fakePage();
	const store = await openStore({
		indexedDB: new IDBFactory(),
		IDBKeyRange,
		recordTypes: [note],
		fetch: (url, init) => server.fetch(url, init)
	});
	device = autoSync(store, {
		signedIn: options.signedIn ?? (() => true),
		timers,
		window: page.window,
		document: page.document
	});
	await synced(device);
	return { server, timers, page, device };
}

function synced(store: SyncingStore): Promise<void> {
	return new Promise((resolve) => {
		const unsubscribe = store.syncState.subscribe((state) => {
			if (state === 'syncing') return;
			queueMicrotask(() => unsubscribe());
			resolve();
		});
	});
}

describe('sync runs by itself', () => {
	it('runs two syncs asked for at once one after the other, never together', async () => {
		const { server, device } = await start();
		server.hold();

		const first = device.sync();
		const second = device.sync();
		await vi.waitFor(() => expect(server.requests).toHaveLength(2));
		server.release();
		await Promise.all([first, second]);

		expect(server.mostAtOnce).toBe(1);
		expect(server.requests).toHaveLength(3);
	});

	it('runs one more sync after the running one, however many are asked for meanwhile', async () => {
		const { server, device } = await start();
		const id = newId();
		server.hold();

		const running = device.sync();
		await vi.waitFor(() => expect(server.requests).toHaveLength(2));
		await device.write('note', id, { text: 'made during a sync' });
		const asked = [device.sync(), device.sync(), device.sync()];
		server.release();
		await Promise.all([running, ...asked]);

		expect(server.requests).toHaveLength(3);
		expect(server.requests[2].changes.map((change) => change.value)).toEqual([
			'made during a sync'
		]);
	});

	it('starts no sync once closed', async () => {
		const { server, timers, page, device } = await start();
		await device.write('note', newId(), { text: 'written just before closing' });

		device.close();
		page.show('hidden');
		page.show('visible');
		page.goOnline();
		await timers.advance(60 * MINUTE);

		expect(server.requests).toHaveLength(1);
		expect(get(device.syncState)).toBe('idle');
		expect(timers.pending).toBe(0);
		await expect(device.read('note')).rejects.toThrow('Database has been closed');
	});

	it('runs without the browser events, and closes', async () => {
		const server = fakeServer();
		const store = await openStore({
			indexedDB: new IDBFactory(),
			IDBKeyRange,
			recordTypes: [note],
			fetch: (url, init) => server.fetch(url, init)
		});
		const device = autoSync(store, { signedIn: () => true, timers: fakeTimers() });
		await synced(device);

		expect(server.requests).toHaveLength(1);
		expect(() => device.close()).not.toThrow();
	});

	it('does not run the sync asked for meanwhile when the running one fails', async () => {
		const { server, device } = await start();
		server.status = 503;
		server.hold();

		const running = device.sync();
		await vi.waitFor(() => expect(server.requests).toHaveLength(2));
		const asked = device.sync();
		server.release();
		await Promise.all([running, asked]);

		expect(server.requests).toHaveLength(2);
		expect(get(device.syncState)).toBe('offline');
	});
});
