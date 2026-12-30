import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { get } from 'svelte/store';
import { afterEach, expect, it, vi } from 'vitest';
import type { SyncingStore } from './sync/auto-sync.js';

const ORIGIN = 'http://fitally.test';

let opened: SyncingStore | undefined;

afterEach(() => {
	opened?.close();
	opened = undefined;
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
	vi.unstubAllEnvs();
});

const json = (body: unknown) =>
	new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });

const sessionOf = (email: string | null) =>
	email ? { user: { id: 'owner', email, name: 'Owner' }, session: { id: 'auth-session' } } : null;

const UNREACHABLE = Symbol('unreachable');

type SessionReply = string | number | null | typeof UNREACHABLE;

async function launch(
	signedInAs: string | null,
	serverSays: SessionReply = signedInAs,
	syncSays: number | typeof UNREACHABLE = 401
) {
	const items = new Map<string, string>();
	if (signedInAs) items.set('fitally.session.email', signedInAs);
	const paths: string[] = [];
	const server: { session: SessionReply | Promise<SessionReply> } = { session: serverSays };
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
		const path = new URL(url instanceof Request ? url.url : url, ORIGIN).pathname;
		paths.push(path);
		if (path === '/api/auth/get-session') {
			return Promise.resolve(server.session).then((session) => {
				if (session === UNREACHABLE) throw new TypeError('Failed to fetch');
				if (typeof session === 'number') return new Response(null, { status: session });
				return json(sessionOf(session));
			});
		}
		if (syncSays === UNREACHABLE) return Promise.reject(new TypeError('Failed to fetch'));
		return Promise.resolve(new Response(null, { status: syncSays }));
	});
	vi.resetModules();
	const { deviceStore, refreshAuthSessionAndSync } = await import('./device-store.js');
	return {
		open: async () => (opened = await deviceStore()),
		window,
		server,
		refreshAuthSessionAndSync,
		cachedEmail: () => items.get('fitally.session.email') ?? null,
		syncs: () => paths.filter((path) => path === '/api/sync'),
		sessionChecks: () => paths.filter((path) => path === '/api/auth/get-session')
	};
}

it('signed out, the app sends no sync, even when the connection returns', async () => {
	const { open, window, syncs } = await launch(null);
	const store = await open();

	window.dispatchEvent(new Event('online'));
	await store.sync();

	expect(syncs()).toEqual([]);
	expect(get(store.syncState)).toBe('sign-in');
});

it('signed in, the app sends a sync', async () => {
	const { open, syncs } = await launch('owner@example.com');
	const store = await open();

	await store.sync();

	expect(syncs().length).toBeGreaterThan(0);
});

it('on launch, when the server says signed out, the app sends no sync', async () => {
	const { open, refreshAuthSessionAndSync, syncs } = await launch(null, null);

	await refreshAuthSessionAndSync();
	const store = await open();
	await store.sync();

	expect(syncs()).toEqual([]);
	expect(get(store.syncState)).toBe('sign-in');
});

it('on launch, when the server says signed in, the app sends a sync', async () => {
	const { open, refreshAuthSessionAndSync, syncs } = await launch(null, 'owner@example.com');

	await refreshAuthSessionAndSync();
	await open();

	expect(syncs().length).toBeGreaterThan(0);
});

it('on launch with a cached email whose session has ended, the app sends no sync', async () => {
	const { open, refreshAuthSessionAndSync, syncs } = await launch('owner@example.com', null);

	const store = await open();
	await refreshAuthSessionAndSync();
	await store.sync();

	expect(syncs()).toEqual([]);
	expect(get(store.syncState)).toBe('sign-in');
});

it('on launch, the app asks the server for the Auth Session once', async () => {
	const { open, refreshAuthSessionAndSync, sessionChecks } = await launch('owner@example.com');

	const store = await open();
	await refreshAuthSessionAndSync();
	await store.sync();

	expect(sessionChecks()).toEqual(['/api/auth/get-session']);
});

it('on launch, when the server says signed out, the app does not ask again when the connection returns', async () => {
	const { open, window, refreshAuthSessionAndSync, sessionChecks } = await launch(null, null);
	const store = await open();
	await refreshAuthSessionAndSync();

	window.dispatchEvent(new Event('online'));
	await store.sync();

	expect(sessionChecks()).toEqual(['/api/auth/get-session']);
});

it('on launch, when the Auth Session refresh fails, the app syncs with the cached email', async () => {
	const { open, refreshAuthSessionAndSync, syncs } = await launch('owner@example.com', UNREACHABLE);

	await open();
	await refreshAuthSessionAndSync();

	expect(syncs().length).toBeGreaterThan(0);
});

it('on a first sign-in with no answer to the session check, the app asks again when the connection returns, then syncs', async () => {
	const { open, window, server, refreshAuthSessionAndSync, syncs } = await launch(
		null,
		UNREACHABLE
	);
	await open();
	await refreshAuthSessionAndSync();

	server.session = 'owner@example.com';
	window.dispatchEvent(new Event('online'));

	await vi.waitFor(() => expect(syncs().length).toBeGreaterThan(0));
});

it('when the connection returns during a session check that then gets no answer, the app asks again at once, then syncs', async () => {
	const check = Promise.withResolvers<SessionReply>();
	const { open, window, server, syncs, sessionChecks } = await launch(null);
	server.session = check.promise;
	await open();
	await vi.waitFor(() => expect(sessionChecks()).toHaveLength(1));

	server.session = 'owner@example.com';
	window.dispatchEvent(new Event('online'));
	check.resolve(UNREACHABLE);

	await vi.waitFor(() => expect(syncs().length).toBeGreaterThan(0));
	expect(sessionChecks()).toHaveLength(2);
});

it('on a first sign-in with an error reply to the session check, the next sync asks again, then syncs', async () => {
	const { open, server, syncs, sessionChecks } = await launch(null, 503);
	const store = await open();
	await store.sync();

	server.session = 'owner@example.com';
	await store.sync();

	expect(sessionChecks()).toHaveLength(2);
	expect(syncs().length).toBeGreaterThan(0);
});

it('when the server answers a sync with 401, the app forgets the sign-in and sends no more syncs', async () => {
	const { open, refreshAuthSessionAndSync, syncs, cachedEmail } = await launch(
		'owner@example.com',
		UNREACHABLE,
		401
	);

	const store = await open();
	await refreshAuthSessionAndSync();
	const sent = syncs().length;
	await store.sync();

	expect(sent).toBeGreaterThan(0);
	expect(syncs()).toHaveLength(sent);
	expect(cachedEmail()).toBeNull();
	expect(get(store.syncState)).toBe('sign-in');
});

it('when a sync cannot reach the server, the app keeps the sign-in', async () => {
	const { open, refreshAuthSessionAndSync, syncs, cachedEmail } = await launch(
		'owner@example.com',
		UNREACHABLE,
		UNREACHABLE
	);

	const store = await open();
	await refreshAuthSessionAndSync();
	await store.sync();

	expect(syncs().length).toBeGreaterThan(1);
	expect(cachedEmail()).toBe('owner@example.com');
	expect(get(store.syncState)).toBe('offline');
});

function browserThatKeepsData(grants: boolean) {
	const items = new Map<string, string>();
	let kept = false;
	const asked: boolean[] = [];
	vi.stubGlobal('localStorage', {
		getItem: (key: string) => items.get(key) ?? null,
		setItem: (key: string, value: string) => void items.set(key, value),
		removeItem: (key: string) => void items.delete(key)
	});
	vi.stubGlobal('navigator', {
		storage: {
			persisted: () => Promise.resolve(kept),
			persist: () => {
				asked.push(grants);
				return Promise.resolve((kept = grants));
			}
		}
	});
	return {
		asked,
		launch: async () => {
			vi.resetModules();
			const { keepDeviceData } = await import('./device-store.js');
			return keepDeviceData();
		}
	};
}

it('when the browser refuses to keep the data, the app says so on each launch and asks once', async () => {
	const browser = browserThatKeepsData(false);

	expect(await browser.launch()).toBe(false);
	expect(await browser.launch()).toBe(false);

	expect(browser.asked).toEqual([false]);
});

it('when the browser keeps the data, the app says so on each launch and asks once', async () => {
	const browser = browserThatKeepsData(true);

	expect(await browser.launch()).toBe(true);
	expect(await browser.launch()).toBe(true);

	expect(browser.asked).toEqual([true]);
});

it('after resetDeviceStore the app opens a new device store and asks the browser again', async () => {
	const browser = browserThatKeepsData(false);
	await launch(null);
	const { deviceStore, keepDeviceData, resetDeviceStore } = await import('./device-store.js');
	const first = await deviceStore();
	await keepDeviceData();
	localStorage.removeItem('fitally.storage.asked');

	await resetDeviceStore();

	expect(await deviceStore()).not.toBe(first);
	await keepDeviceData();
	expect(browser.asked).toEqual([false, false]);
	opened = await deviceStore();
});

it('a device store asked for during a reset opens only after the old one has closed', async () => {
	await launch(null);
	const { deviceStore, resetDeviceStore } = await import('./device-store.js');
	const first = await deviceStore();
	const { DeviceDb } = await import('./sync/database.js');
	const closing = vi.spyOn(first, 'close');
	const opening = vi.spyOn(DeviceDb.prototype, 'deviceId');

	const resetting = resetDeviceStore();
	const second = deviceStore();
	await resetting;
	opened = await second;

	expect(opened).not.toBe(first);
	expect(closing).toHaveBeenCalledOnce();
	expect(opening).toHaveBeenCalledOnce();
	expect(closing.mock.invocationCallOrder[0]).toBeLessThan(opening.mock.invocationCallOrder[0]);
});

it('rows share one Exercise library per device store, and a new store gets a new library', async () => {
	await launch(null);
	const { deviceExercises, resetDeviceStore } = await import('./device-store.js');
	const first = await deviceExercises();

	expect(await deviceExercises()).toBe(first);
	await resetDeviceStore();

	expect(await deviceExercises()).not.toBe(first);
	opened = await (await import('./device-store.js')).deviceStore();
});
