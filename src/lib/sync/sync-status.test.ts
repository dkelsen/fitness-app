// The sync status on two Devices and one server: the counts and states that Settings and
// the navigation bar dot show, after writes, a sync, a 401 and a network error.
import type { Readable } from 'svelte/store';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { fakeTimers } from '../testing/fake-timers.js';
import { createSyncWorld, type Fetch, type SyncWorld } from '../testing/sync-world.js';
import { autoSync, type SyncingStore, type SyncStatus } from './auto-sync.js';
import { newId } from './uuid.js';

const note = { name: 'note', fields: ['text'] };

let world: SyncWorld;

beforeAll(async () => {
	world = await createSyncWorld({ recordTypes: [note] });
});

afterAll(async () => {
	await world?.close();
});

/** Keeps a subscription open, so a test can wait for the live status to change. */
function watch<T>(readable: Readable<T>): { readonly current: T } {
	let current!: T;
	readable.subscribe((value) => (current = value));
	return {
		get current() {
			return current;
		}
	};
}

/**
 * A Device whose sync runs by itself, reaches the server through `reach()`, and whose wall
 * clock reads `clock.now`.
 */
async function phone(reach: () => Fetch, clock = { now: 1_000_000 }): Promise<SyncingStore> {
	const store = await world.device({
		fetch: (input, init) => reach()(input, init),
		now: () => clock.now
	});
	return autoSync(store, { signedIn: () => true, timers: fakeTimers() });
}

describe('the sync status', () => {
	it('counts the changes waiting, and after a sync none, with the time of that sync', async () => {
		const clock = { now: 1_000_000 };
		const device = await phone(() => world.ownerFetch, clock);
		await device.sync();
		const status = watch(device.status);
		await expect
			.poll(() => status.current)
			.toEqual<SyncStatus>({
				state: 'idle',
				waiting: 0,
				lastSyncedAt: 1_000_000
			});

		const id = newId();
		await device.write('note', id, { text: 'one' });
		await device.write('note', newId(), { text: 'two' });
		await device.remove('note', id);
		await expect.poll(() => status.current.waiting).toBe(3);

		clock.now = 2_000_000;
		await device.sync();
		await expect
			.poll(() => status.current)
			.toEqual<SyncStatus>({
				state: 'idle',
				waiting: 0,
				lastSyncedAt: 2_000_000
			});
	});

	it('shows syncing while a sync runs, with the changes still waiting', async () => {
		let answer = () => {};
		const held = new Promise<void>((resolve) => (answer = resolve));
		const device = await phone(() => async (input, init) => {
			await held;
			return world.ownerFetch(input, init);
		});
		await device.write('note', newId(), { text: 'on its way' });
		const status = watch(device.status);

		const syncing = device.sync();
		await expect
			.poll(() => status.current)
			.toEqual<SyncStatus>({
				state: 'syncing',
				waiting: 1,
				lastSyncedAt: undefined,
				pulled: 0
			});
		answer();
		await syncing;
		await expect
			.poll(() => status.current)
			.toEqual<SyncStatus>({
				state: 'idle',
				waiting: 0,
				lastSyncedAt: 1_000_000
			});
	});

	it('shows an error, keeps the count and the last sync, when the server refuses a batch (400)', async () => {
		const device = await phone(() => world.ownerFetch);
		await device.sync();
		const status = watch(device.status);

		// Over the 64 KB the server takes for one value: it refuses the whole batch.
		await device.write('note', newId(), { text: 'x'.repeat(65 * 1024) });
		await device.write('note', newId(), { text: 'a good change in the same batch' });
		await device.sync();

		await expect
			.poll(() => status.current)
			.toEqual<SyncStatus>({
				state: 'error',
				waiting: 2,
				lastSyncedAt: 1_000_000
			});
	});

	it('keeps the count and the last sync, with "Sign in to sync", after a 401', async () => {
		let fetch = world.ownerFetch;
		const device = await phone(() => fetch);
		await device.sync();
		await device.write('note', newId(), { text: 'one' });
		await device.write('note', newId(), { text: 'two' });
		const status = watch(device.status);

		fetch = world.fetchAs('');
		await device.sync();

		await expect
			.poll(() => status.current)
			.toEqual<SyncStatus>({
				state: 'sign-in',
				waiting: 2,
				lastSyncedAt: 1_000_000
			});
	});

	it('keeps the count and the last sync, offline, after a network error', async () => {
		let fetch = world.ownerFetch;
		const device = await phone(() => fetch);
		await device.sync();
		await device.write('note', newId(), { text: 'written with no signal' });
		const status = watch(device.status);

		fetch = () => Promise.reject(new TypeError('fetch failed'));
		await device.sync();

		await expect
			.poll(() => status.current)
			.toEqual<SyncStatus>({
				state: 'offline',
				waiting: 1,
				lastSyncedAt: 1_000_000
			});
	});

	it('counts on each Device only its own waiting changes, and none once both synced', async () => {
		const phoneClock = { now: 1_000_000 };
		const laptopClock = { now: 5_000_000 };
		const device = await phone(() => world.ownerFetch, phoneClock);
		const laptop = await phone(() => world.ownerFetch, laptopClock);
		const onPhone = watch(device.status);
		const onLaptop = watch(laptop.status);

		await device.write('note', newId(), { text: 'from the phone' });
		await laptop.write('note', newId(), { text: 'from the laptop' });
		await laptop.write('note', newId(), { text: 'also from the laptop' });
		await expect.poll(() => onPhone.current.waiting).toBe(1);
		await expect.poll(() => onLaptop.current.waiting).toBe(2);

		await device.sync();
		await laptop.sync();
		await device.sync();
		await expect
			.poll(() => onPhone.current)
			.toEqual<SyncStatus>({
				state: 'idle',
				waiting: 0,
				lastSyncedAt: 1_000_000
			});
		await expect
			.poll(() => onLaptop.current)
			.toEqual<SyncStatus>({
				state: 'idle',
				waiting: 0,
				lastSyncedAt: 5_000_000
			});
	});
});
