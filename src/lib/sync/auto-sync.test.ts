import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { get } from 'svelte/store';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { fakeTimers, type FakeTimers } from '../testing/fake-timers.js';
import { fakePage, fakeServer } from '../testing/fake-sync-server.js';
import { createSyncWorld, recording, type SyncWorld } from '../testing/sync-world.js';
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

	it.each<[string, (device: SyncingStore, id: string) => Promise<void>]>([
		[
			'writes several records at once',
			(device, id) =>
				device.writeMany([
					{ recordType: 'note', id, fields: { text: 'Bench' } },
					{ recordType: 'note', id: newId(), fields: { text: 'Squat' } }
				])
		],
		[
			'deletes several records at once',
			(device, id) => device.removeMany([{ recordType: 'note', id }])
		]
	])('runs 2 seconds after the app %s', async (_what, change) => {
		const { server, timers, device } = await start();

		await change(device, newId());
		await timers.advance(1999);
		expect(server.requests).toHaveLength(1);
		await timers.advance(1);

		await vi.waitFor(() => expect(server.requests).toHaveLength(2));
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

	it('syncs again at once when the phone comes online during a sync that fails', async () => {
		const { server, page, device } = await start();
		server.status = 503;
		server.hold();
		const running = device.sync();
		await vi.waitFor(() => expect(server.requests).toHaveLength(2));
		const unsubscribe = device.syncState.subscribe((state) => {
			if (state === 'offline') server.status = 200;
		});

		page.goOnline();
		server.release();
		await running;
		unsubscribe();

		expect(server.requests).toHaveLength(3);
		expect(get(device.syncState)).toBe('idle');
	});

	it('tries only once more when the connection stays bad after the phone comes online', async () => {
		const { server, page, device } = await start();
		server.status = 503;
		server.hold();
		const running = device.sync();
		await vi.waitFor(() => expect(server.requests).toHaveLength(2));

		page.goOnline();
		server.release();
		await running;

		expect(server.requests).toHaveLength(3);
		expect(get(device.syncState)).toBe('offline');
	});

	it('does not repeat a failing sync that the returning connection started', async () => {
		const { server, page, device } = await start();
		server.status = 503;

		page.goOnline();
		await device.sync();

		expect(server.requests).toHaveLength(2);
		expect(get(device.syncState)).toBe('offline');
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

describe('sync waits until the app is ready', () => {
	async function startWaiting(signedIn: () => boolean) {
		const server = fakeServer();
		const page = fakePage();
		const store = await openStore({
			indexedDB: new IDBFactory(),
			IDBKeyRange,
			recordTypes: [note],
			fetch: (url, init) => server.fetch(url, init)
		});
		let setReady = () => {};
		const ready = new Promise<void>((resolve) => (setReady = resolve));
		let readyAsked = 0;
		device = autoSync(store, {
			signedIn,
			ready: () => {
				readyAsked++;
				return ready;
			},
			timers: fakeTimers(),
			window: page.window,
			document: page.document
		});
		return { server, page, device, setReady, readyAsked: () => readyAsked };
	}

	it('sends no sync before it is ready, then sends it', async () => {
		const { server, page, device, setReady, readyAsked } = await startWaiting(() => true);

		page.goOnline();
		const asked = device.sync();
		expect(readyAsked()).toBeGreaterThan(0);
		expect(get(device.syncState)).toBe('idle');
		expect(server.requests).toHaveLength(0);

		setReady();
		await asked;

		expect(server.requests.length).toBeGreaterThan(0);
		expect(get(device.syncState)).toBe('idle');
	});

	it('when signed out once ready, sends no sync and asks to sign in', async () => {
		let signedIn = true;
		const { server, device, setReady } = await startWaiting(() => signedIn);

		const asked = device.sync();
		signedIn = false;
		setReady();
		await asked;

		expect(server.requests).toHaveLength(0);
		expect(get(device.syncState)).toBe('sign-in');
	});
});

describe('when getting ready fails', () => {
	let world: SyncWorld;

	beforeAll(async () => {
		world = await createSyncWorld({ recordTypes: [note] });
	});

	afterAll(async () => {
		await world?.close();
	});

	it('sends no sync and shows the error', async () => {
		const server = recording(world.ownerFetch);
		const store = await world.device({ fetch: server.fetch });
		device = autoSync(store, {
			signedIn: () => true,
			ready: () => Promise.reject(new Error('Auth Session refresh failed'))
		});

		await device.sync();

		expect(server.exchanges).toHaveLength(0);
		expect(get(device.syncState)).toBe('error');
	});
});

describe('when the server answers the sync', () => {
	let world: SyncWorld;

	beforeAll(async () => {
		world = await createSyncWorld({ recordTypes: [note] });
	});

	afterAll(async () => {
		await world?.close();
	});

	async function syncWith(fetch: (input: string, init?: RequestInit) => Promise<Response>) {
		let signedOut = 0;
		const store = await world.device({ fetch });
		device = autoSync(store, { signedIn: () => true, signedOut: () => signedOut++ });
		await device.sync();
		return { signedOut: () => signedOut, device };
	}

	it('with 401, signs out once and asks to sign in', async () => {
		const { signedOut, device } = await syncWith(world.fetchAs('no-auth-session=1'));

		expect(signedOut()).toBe(1);
		expect(get(device.syncState)).toBe('sign-in');
	});

	it('with 403, stays signed in and asks to sign in', async () => {
		const { signedOut, device } = await syncWith(
			world.fetchAs(world.ownerCookie, { allowedEmail: 'someone-else@example.com' })
		);

		expect(signedOut()).toBe(0);
		expect(get(device.syncState)).toBe('sign-in');
	});

	it('when it cannot reach the server, stays signed in', async () => {
		const { signedOut, device } = await syncWith(() =>
			Promise.reject(new TypeError('Failed to fetch'))
		);

		expect(signedOut()).toBe(0);
		expect(get(device.syncState)).toBe('offline');
	});

	it('with 200, stays signed in', async () => {
		const { signedOut, device } = await syncWith(world.ownerFetch);

		expect(signedOut()).toBe(0);
		expect(get(device.syncState)).toBe('idle');
	});
});
