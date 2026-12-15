// Two Devices and one server: what sync does by itself when the Owner is signed out, the
// Auth Session expired, the account is not allowed, or the server can't be reached.
import { get } from 'svelte/store';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { fakeTimers } from '../testing/fake-timers.js';
import { createSyncWorld, OWNER_EMAIL, type Fetch, type SyncWorld } from '../testing/sync-world.js';
import { autoSync, type SyncingStore } from './auto-sync.js';
import type { Store } from './store.js';
import { newId } from './uuid.js';

const note = { name: 'note', fields: ['text'] };
const DAY = 24 * 60 * 60 * 1000;

let world: SyncWorld;

beforeAll(async () => {
	world = await createSyncWorld({ recordTypes: [note] });
});

afterAll(async () => {
	await world?.close();
});

afterEach(() => {
	vi.useRealTimers();
});

/** The note with `id` as the Device shows it, or undefined. */
async function noteOn(device: Store, id: string) {
	return (await device.read('note')).find((record) => record.id === id);
}

/**
 * A Device whose sync runs by itself and reaches the server through `reach()`, so a test
 * can change how it gets there.
 */
async function phone(
	reach: () => Fetch,
	signedIn: () => boolean = () => true
): Promise<SyncingStore> {
	const store = await world.device({ fetch: (input, init) => reach()(input, init) });
	const device = autoSync(store, { signedIn, timers: fakeTimers() });
	await device.sync();
	return device;
}

describe('sync runs by itself, on two Devices', () => {
	it('keeps the outbox waiting with "Sign in to sync" when the Auth Session expired', async () => {
		const cookie = await world.signIn(OWNER_EMAIL);
		let fetch = world.fetchAs(cookie);
		const device = await phone(() => fetch);
		const laptop = await world.device();
		const id = newId();

		vi.useFakeTimers({ toFake: ['Date'] });
		vi.setSystemTime(Date.now() + 366 * DAY);
		await device.write('note', id, { text: 'written after the Auth Session expired' });
		await device.sync();
		vi.useRealTimers();

		expect(get(device.syncState)).toBe('sign-in');
		await laptop.sync();
		expect(await noteOn(laptop, id)).toBeUndefined();

		fetch = world.fetchAs(await world.signIn(OWNER_EMAIL));
		await device.sync();
		await laptop.sync();
		expect(get(device.syncState)).toBe('idle');
		expect(await noteOn(laptop, id)).toEqual({
			id,
			text: 'written after the Auth Session expired'
		});
	});

	it('keeps the outbox waiting with "Sign in to sync" when the email is not the allowed one', async () => {
		let fetch = world.fetchAs(world.ownerCookie, { allowedEmail: 'someone-else@example.com' });
		const device = await phone(() => fetch);
		const laptop = await world.device();
		const id = newId();

		await device.write('note', id, { text: 'written with the wrong email' });
		await device.sync();

		expect(get(device.syncState)).toBe('sign-in');
		await laptop.sync();
		expect(await noteOn(laptop, id)).toBeUndefined();

		fetch = world.ownerFetch;
		await device.sync();
		await laptop.sync();
		expect(await noteOn(laptop, id)).toEqual({ id, text: 'written with the wrong email' });
	});

	it.each([
		['a network error', (): Promise<Response> => Promise.reject(new TypeError('fetch failed'))],
		['a 5xx', (): Promise<Response> => Promise.resolve(new Response(null, { status: 502 }))]
	])('leaves no error state and keeps the outbox after %s', async (_, fail) => {
		let fetch: Fetch = fail;
		const device = await phone(() => fetch);
		const laptop = await world.device();
		const id = newId();

		await device.write('note', id, { text: 'written while the server was away' });
		await expect(device.sync()).resolves.toBeUndefined();
		expect(get(device.syncState)).toBe('offline');

		fetch = world.ownerFetch;
		await device.sync();
		await laptop.sync();
		expect(get(device.syncState)).toBe('idle');
		expect(await noteOn(laptop, id)).toEqual({ id, text: 'written while the server was away' });
	});

	it('takes changes written before sign-in to the other Device after the first signed-in sync', async () => {
		let signedIn = false;
		const device = await phone(
			() => world.ownerFetch,
			() => signedIn
		);
		const laptop = await world.device();
		const id = newId();

		await device.write('note', id, { text: 'written before sign-in' });
		await device.sync();
		expect(get(device.syncState)).toBe('sign-in');
		await laptop.sync();
		expect(await noteOn(laptop, id)).toBeUndefined();

		signedIn = true;
		await device.sync();
		await laptop.sync();
		expect(await noteOn(laptop, id)).toEqual({ id, text: 'written before sign-in' });
	});
});
