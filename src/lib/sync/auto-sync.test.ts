// Sync runs by itself: the triggers, one sync at a time, and the sync state.
// One Device on a fake server that answers like the real one and counts the syncs.
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { get } from 'svelte/store';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeTimers, type FakeTimers } from '../testing/fake-timers.js';
import { autoSync, SYNC_AFTER_CHANGE_MS, type SyncingStore, type SyncStatus } from './auto-sync.js';
import { formatClock } from './clock.js';
import type { SyncRequest, SyncResponse } from './protocol.js';
import { openStore } from './store.js';
import { newId } from './uuid.js';

/** The server's change log ID in the fake answers: one log, never reset. */
const CHANGE_LOG_ID = '0193b3a0-0000-7000-8000-0000000010a0';

const note = { name: 'note', fields: ['text'] };
const MINUTE = 60_000;

/** A server that confirms every change it gets. `hold()` keeps its answers back. */
function fakeServer() {
	const requests: SyncRequest[] = [];
	let seq = 0;
	let running = 0;
	let held: Promise<void> | undefined;
	let release = () => {};
	const server = {
		requests,
		/** The most syncs that ran at the same time. */
		mostAtOnce: 0,
		/** The status of the next answers. 200 by default. */
		status: 200,
		/** True: the server can't be reached. */
		down: false,
		/** True: the server answers 200 with a body that is not a sync answer. */
		garbled: false,
		/** Keeps the answers back until `release()`. */
		hold() {
			held = new Promise((resolve) => (release = resolve));
		},
		release() {
			held = undefined;
			release();
		},
		async fetch(_url: string, init?: RequestInit): Promise<Response> {
			if (server.down) throw new TypeError('fetch failed');
			const request = JSON.parse(init?.body as string) as SyncRequest;
			requests.push(request);
			running++;
			server.mostAtOnce = Math.max(server.mostAtOnce, running);
			try {
				await held;
				if (server.status !== 200) return new Response(null, { status: server.status });
				if (server.garbled) return new Response('<html>not the sync answer</html>');
				const changes = request.changes.map((change) => ({ ...change, seq: ++seq }));
				const answer: SyncResponse = {
					changes,
					nextSeq: seq,
					more: false,
					restoreNumber: 0,
					changeLogId: CHANGE_LOG_ID,
					freshStart: false
				};
				return Response.json(answer);
			} finally {
				running--;
			}
		}
	};
	return server;
}

function fakePage() {
	const window = new EventTarget();
	const visibility: { visibilityState: DocumentVisibilityState } = { visibilityState: 'visible' };
	const document = Object.assign(new EventTarget(), visibility);
	return {
		window,
		document,
		show(state: DocumentVisibilityState) {
			document.visibilityState = state;
			document.dispatchEvent(new Event('visibilitychange'));
		},
		goOnline() {
			window.dispatchEvent(new Event('online'));
		}
	};
}

type FakeServer = ReturnType<typeof fakeServer>;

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

/** Waits until no sync runs. */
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
	it('syncs on launch', async () => {
		const { server } = await start();

		expect(server.requests).toHaveLength(1);
		expect(get(device!.syncState)).toBe('idle');
	});

	it('syncs once, about 2 s after the last of many writes', async () => {
		const { server, timers, device } = await start();
		const id = newId();

		for (const text of ['B', 'Be', 'Ben', 'Bench']) {
			await device.write('note', id, { text });
			await timers.advance(500);
			await synced(device);
		}
		expect(server.requests).toHaveLength(1);

		await timers.advance(1500);
		await synced(device);
		expect(server.requests).toHaveLength(2);
		expect(server.requests[1].changes.map((change) => change.value)).toEqual([
			'B',
			'Be',
			'Ben',
			'Bench'
		]);
	});

	it('syncs about 2 s after a delete', async () => {
		const { server, timers, device } = await start();

		await device.remove('note', newId());
		await timers.advance(1999);
		expect(server.requests).toHaveLength(1);
		await timers.advance(1);
		await synced(device);

		expect(server.requests).toHaveLength(2);
		expect(server.requests[1].changes.map((change) => change.field)).toEqual(['deleted']);
	});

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

	it('syncs when the app is visible again, not when it is hidden', async () => {
		const { server, page, device } = await start();

		page.show('hidden');
		await synced(device);
		expect(server.requests).toHaveLength(1);
		page.show('visible');
		await synced(device);

		expect(server.requests).toHaveLength(2);
	});

	it('syncs when the connection returns', async () => {
		const { server, page, device } = await start();

		page.goOnline();
		await synced(device);

		expect(server.requests).toHaveLength(2);
	});

	it('syncs every 5 minutes while the app is visible, and not while it is hidden', async () => {
		const { server, timers, page, device } = await start();

		await timers.advance(5 * MINUTE - 1);
		expect(server.requests).toHaveLength(1);
		await timers.advance(1);
		await synced(device);
		expect(server.requests).toHaveLength(2);
		await timers.advance(5 * MINUTE);
		await synced(device);
		expect(server.requests).toHaveLength(3);

		page.show('hidden');
		await timers.advance(60 * MINUTE);
		expect(server.requests).toHaveLength(3);

		page.show('visible');
		await synced(device);
		expect(server.requests).toHaveLength(4);
		await timers.advance(5 * MINUTE);
		await synced(device);
		expect(server.requests).toHaveLength(5);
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

	it('runs no sync while signed out, and asks to sign in', async () => {
		const { server, timers, page, device } = await start({ signedIn: () => false });
		await device.write('note', newId(), { text: 'written signed out' });

		await timers.advance(SYNC_AFTER_CHANGE_MS);
		page.goOnline();
		await device.sync();

		expect(server.requests).toHaveLength(0);
		expect(get(device.syncState)).toBe('sign-in');
	});

	it('sends the changes made while signed out on the first sync after sign-in', async () => {
		let signedIn = false;
		const { server, device } = await start({ signedIn: () => signedIn });
		await device.write('note', newId(), { text: 'written signed out' });
		await device.sync();

		signedIn = true;
		await device.sync();

		expect(server.requests).toHaveLength(1);
		expect(server.requests[0].changes.map((change) => change.value)).toEqual([
			'written signed out'
		]);
		expect(get(device.syncState)).toBe('idle');
	});

	it.each([401, 403])('stops and asks to sign in when the server answers %i', async (status) => {
		const { server, device } = await start();
		server.status = status;

		await device.write('note', newId(), { text: 'waits for sign-in' });
		await device.sync();

		expect(get(device.syncState)).toBe('sign-in');
	});

	it.each([
		['the server answers 500', (server: FakeServer) => (server.status = 500)],
		['the server answers 503', (server: FakeServer) => (server.status = 503)],
		['the server cannot be reached', (server: FakeServer) => (server.down = true)]
	])('stops quietly when %s, and sends the outbox on the next sync', async (_, fail) => {
		const { server, page, device } = await start();
		fail(server);
		await device.write('note', newId(), { text: 'waits for the server' });

		await expect(device.sync()).resolves.toBeUndefined();
		expect(get(device.syncState)).toBe('offline');

		server.status = 200;
		server.down = false;
		page.goOnline();
		await synced(device);
		expect(server.requests.at(-1)?.changes.map((change) => change.value)).toEqual([
			'waits for the server'
		]);
		expect(get(device.syncState)).toBe('idle');
	});

	it.each([
		['the server answers 400', (server: FakeServer) => (server.status = 400)],
		['the server answers 404', (server: FakeServer) => (server.status = 404)],
		['the server answers 413', (server: FakeServer) => (server.status = 413)],
		['the answer cannot be read', (server: FakeServer) => (server.garbled = true)]
	])(
		'stops with an error when %s, keeps the outbox, and clears it once a sync works',
		async (_, fail) => {
			const { server, page, device } = await start();
			fail(server);
			await device.write('note', newId(), { text: 'waits through an error' });

			await expect(device.sync()).resolves.toBeUndefined();
			expect(get(device.syncState)).toBe('error');

			server.status = 200;
			server.garbled = false;
			page.goOnline();
			await synced(device);
			expect(server.requests.at(-1)?.changes.map((change) => change.value)).toEqual([
				'waits through an error'
			]);
			expect(get(device.syncState)).toBe('idle');
		}
	);

	it('is idle again after a sync works, once a sync was refused', async () => {
		const { server, device } = await start();
		server.status = 401;
		await device.sync();

		server.status = 200;
		await device.sync();

		expect(get(device.syncState)).toBe('idle');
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

describe('the sync status during a catch-up', () => {
	/**
	 * A server with `pages` pages of `perPage` changes from another Device.
	 * `hold(n)` keeps the answer for page n (from 0) back until `release()`.
	 */
	function pagingServer(pages: number, perPage: number) {
		const other = newId();
		let gate: { page: number; open: Promise<void>; arrived: () => void } | undefined;
		const server = {
			hold(page: number) {
				let release = () => {};
				let arrived = () => {};
				const open = new Promise<void>((resolve) => (release = resolve));
				const reached = new Promise<void>((resolve) => (arrived = resolve));
				gate = { page, open, arrived };
				return { reached, release };
			},
			async fetch(_url: string, init?: RequestInit): Promise<Response> {
				const { since } = JSON.parse(init?.body as string) as SyncRequest;
				const page = since / perPage;
				if (gate?.page === page) {
					gate.arrived();
					await gate.open;
				}
				const changes = Array.from({ length: page < pages ? perPage : 0 }, (_, i) => ({
					changeId: newId(),
					deviceId: other,
					recordType: 'note',
					recordId: newId(),
					field: 'text',
					value: `change ${since + i + 1}`,
					clock: formatClock(since + i + 1, 0, other),
					seq: since + i + 1
				}));
				const nextSeq = since + changes.length;
				const answer: SyncResponse = {
					changes,
					nextSeq,
					more: nextSeq < pages * perPage,
					restoreNumber: 0,
					changeLogId: CHANGE_LOG_ID,
					freshStart: false
				};
				return Response.json(answer);
			}
		};
		return server;
	}

	it('counts the changes pulled so far while a catch-up runs, and stops counting after', async () => {
		const server = pagingServer(3, 4);
		const store = await openStore({
			indexedDB: new IDBFactory(),
			IDBKeyRange,
			recordTypes: [note],
			fetch: (url, init) => server.fetch(url, init)
		});
		const third = server.hold(2);
		device = autoSync(store, { signedIn: () => true, timers: fakeTimers() });
		const seen: SyncStatus[] = [];
		device.status.subscribe((status) => seen.push(status));

		await third.reached;
		await vi.waitFor(() => expect(seen.at(-1)).toMatchObject({ state: 'syncing', pulled: 8 }));
		third.release();
		await synced(device);

		expect(seen.filter((s) => s.state === 'syncing').map((s) => s.pulled ?? 0)).toEqual(
			expect.arrayContaining([4, 8])
		);
		expect(get(device.status).pulled).toBeUndefined();
		expect(get(device.status).state).toBe('idle');
	});
});
