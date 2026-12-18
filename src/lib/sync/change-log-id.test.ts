import type { Readable } from 'svelte/store';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { fakeTimers } from '../testing/fake-timers.js';
import { createSyncWorld, recording, type SyncWorld } from '../testing/sync-world.js';
import { autoSync, type SyncStatus } from './auto-sync.js';
import type { Store } from './store.js';
import { newId } from './uuid.js';

const note = { name: 'note', fields: ['text'] };

async function notesOn(device: Store, ids: string[]) {
	return (await device.read('note')).filter((record) => ids.includes(record.id));
}

describe('a new change log ID, with a fresh start allowed', () => {
	let world: SyncWorld;

	beforeAll(async () => {
		world = await createSyncWorld({ recordTypes: [note], freshStart: true });
	});

	afterAll(async () => {
		await world?.close();
	});

	it('drops the synced data, keeps the outbox, pulls from the start, then sends the outbox', async () => {
		const sent = recording(world.ownerFetch);
		const phone = await world.device({ fetch: sent.fetch });
		const laptop = await world.device();
		const [mine, theirs, waiting] = [newId(), newId(), newId()].sort();
		await phone.write('note', mine, { text: 'synced from the phone' });
		await phone.sync();
		await laptop.write('note', theirs, { text: 'synced from the laptop' });
		await laptop.sync();
		await phone.sync();
		await world.resetLog();
		await phone.write('note', waiting, { text: 'waiting on the phone' });
		const before = sent.exchanges.length;

		await phone.sync();

		const afterReset = sent.exchanges.slice(before);
		expect(await notesOn(phone, [mine, theirs, waiting])).toEqual([
			{ id: waiting, text: 'waiting on the phone' }
		]);
		expect(afterReset.at(-1)?.request.since).toBe(0);
		expect(afterReset.at(-1)?.request.changes.map((change) => change.recordId)).toEqual([waiting]);
		expect(afterReset.at(-1)?.response?.more).toBe(false);
		const fresh = await world.device();
		await fresh.sync();
		expect(await notesOn(fresh, [mine, theirs, waiting])).toEqual([
			{ id: waiting, text: 'waiting on the phone' }
		]);
		await phone.sync();
		expect(sent.exchanges.at(-1)?.request.changes).toEqual([]);
	});
});

describe('a new change log ID, with no fresh start allowed', () => {
	let world: SyncWorld;

	beforeAll(async () => {
		world = await createSyncWorld({ recordTypes: [note] });
	});

	afterAll(async () => {
		await world?.close();
	});

	it('stops sync with an error status and deletes nothing', async () => {
		const sent = recording(world.ownerFetch);
		const store = await world.device({ fetch: sent.fetch, now: () => 1_000_000 });
		const phone = autoSync(store, { signedIn: () => true, timers: fakeTimers() });
		const [synced, waiting] = [newId(), newId()].sort();
		await phone.write('note', synced, { text: 'synced' });
		await phone.sync();
		const lastSeq = sent.exchanges.at(-1)?.response?.nextSeq;
		await world.resetLog();
		await phone.write('note', waiting, { text: 'waiting' });
		const status = watch(phone.status);
		const before = sent.exchanges.length;

		await phone.sync();
		await phone.sync();

		await expect
			.poll(() => status.current)
			.toEqual<SyncStatus>({ state: 'error', waiting: 1, lastSyncedAt: 1_000_000 });
		expect(await notesOn(phone, [synced, waiting])).toEqual([
			{ id: synced, text: 'synced' },
			{ id: waiting, text: 'waiting' }
		]);
		expect(sent.exchanges.slice(before).map((exchange) => exchange.request.since)).toEqual([
			lastSeq,
			lastSeq
		]);
	});

	it('puts no change in the new log, on the sync that finds it or on later ones', async () => {
		const store = await world.device();
		const phone = autoSync(store, { signedIn: () => true, timers: fakeTimers() });
		const [synced, waiting, later] = [newId(), newId(), newId()].sort();
		await phone.write('note', synced, { text: 'synced' });
		await phone.sync();
		await world.resetLog();
		await phone.write('note', waiting, { text: 'waiting' });

		await phone.sync();
		await phone.write('note', later, { text: 'written after the stop' });
		await phone.sync();

		const fresh = await world.device();
		await fresh.sync();
		expect(await notesOn(fresh, [synced, waiting, later])).toEqual([]);
		expect(await fresh.read('note')).toEqual([]);
	});
});

function watch<T>(readable: Readable<T>): { readonly current: T } {
	let current!: T;
	readable.subscribe((value) => (current = value));
	return {
		get current() {
			return current;
		}
	};
}
