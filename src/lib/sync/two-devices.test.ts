import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createSyncWorld, recording, type SyncWorld } from '../testing/sync-world.js';
import type { Shown, Store } from './store.js';
import { newId } from './uuid.js';

const note = { name: 'note', fields: ['text', 'pinned'] };

let world: SyncWorld;

beforeAll(async () => {
	world = await createSyncWorld({ recordTypes: [note] });
});

afterAll(async () => {
	await world?.close();
});

async function noteOn(device: Store, id: string) {
	return (await device.read('note')).find((record) => record.id === id);
}

describe('two Devices and one server', () => {
	it('shows a write on one Device on the other after both sync', async () => {
		const phone = await world.device();
		const laptop = await world.device();
		const id = newId();

		await phone.write('note', id, { text: 'Bench 5x5', pinned: true });
		await phone.sync();
		await laptop.sync();

		expect(await noteOn(laptop, id)).toEqual({ id, text: 'Bench 5x5', pinned: true });
		expect(await noteOn(phone, id)).toEqual({ id, text: 'Bench 5x5', pinned: true });
	});

	it('keeps the change with the later clock on both when both changed the same field', async () => {
		const phone = await world.device({ now: () => 1_900_000_000_000 });
		const laptop = await world.device({ now: () => 1_900_000_005_000 });
		const id = newId();
		await laptop.write('note', id, { text: 'from the laptop, 5 s later' });
		await phone.write('note', id, { text: 'from the phone' });

		await laptop.sync();
		await phone.sync();
		await laptop.sync();

		expect((await noteOn(phone, id))?.text).toBe('from the laptop, 5 s later');
		expect((await noteOn(laptop, id))?.text).toBe('from the laptop, 5 s later');
	});

	it('keeps both changes when the Devices changed different fields', async () => {
		const phone = await world.device();
		const laptop = await world.device();
		const id = newId();
		await phone.write('note', id, { text: 'Bench 5x5', pinned: false });
		await phone.sync();
		await laptop.sync();

		await phone.write('note', id, { text: 'Bench 5x3' });
		await laptop.write('note', id, { pinned: true });
		await phone.sync();
		await laptop.sync();
		await phone.sync();

		expect(await noteOn(phone, id)).toEqual({ id, text: 'Bench 5x3', pinned: true });
		expect(await noteOn(laptop, id)).toEqual({ id, text: 'Bench 5x3', pinned: true });
	});

	it('takes a delete on one Device to the other', async () => {
		const phone = await world.device();
		const laptop = await world.device();
		const id = newId();
		const kept = newId();
		await phone.write('note', id, { text: 'to delete' });
		await phone.write('note', kept, { text: 'to keep' });
		await phone.sync();
		await laptop.sync();

		await laptop.remove('note', id);
		expect(await noteOn(laptop, id)).toBeUndefined();
		await laptop.sync();
		await phone.sync();

		expect(await noteOn(phone, id)).toBeUndefined();
		expect(await noteOn(phone, kept)).toEqual({ id: kept, text: 'to keep' });
	});

	it('takes an undelete to the other Device and keeps the delete and the undelete in the log', async () => {
		const phone = await world.device();
		const pulled = recording(world.ownerFetch);
		const laptop = await world.device({ fetch: pulled.fetch });
		const id = newId();
		await phone.write('note', id, { text: 'Hip Thrust' });
		await phone.remove('note', id);
		await phone.sync();
		await laptop.sync();
		expect(await noteOn(laptop, id)).toBeUndefined();

		await phone.write('note', id, { deleted: false });
		await phone.sync();
		await laptop.sync();

		expect(await noteOn(laptop, id)).toEqual({ id, text: 'Hip Thrust', deleted: false });
		expect(await noteOn(phone, id)).toEqual({ id, text: 'Hip Thrust', deleted: false });
		const fromLog = pulled.exchanges
			.flatMap((exchange) => exchange.response?.changes ?? [])
			.filter((change) => change.recordId === id);
		expect(fromLog.map((change) => [change.field, change.value])).toEqual([
			['text', 'Hip Thrust'],
			['deleted', true],
			['deleted', false]
		]);
	});

	it('sends changes made in the same millisecond in the order they were written', async () => {
		const sent = recording(world.ownerFetch);
		const phone = await world.device({ fetch: sent.fetch });
		const ids = Array.from({ length: 10 }, () => newId());
		vi.useFakeTimers({ toFake: ['Date'] });
		try {
			for (const id of ids) await phone.write('note', id, { text: 'Squat 3x5' });
		} finally {
			vi.useRealTimers();
		}

		await phone.sync();

		const changes = sent.exchanges[0].request.changes;
		const millisecondsOfIds = new Set(changes.map((change) => change.changeId.slice(0, 13)));
		expect(millisecondsOfIds.size).toBe(1);
		expect(changes.map((change) => change.recordId)).toEqual(ids);
	});

	it('sends nothing again and changes nothing when syncing again', async () => {
		const sent = recording(world.ownerFetch);
		const phone = await world.device({ fetch: sent.fetch });
		const laptop = await world.device();
		const id = newId();
		await phone.write('note', id, { text: 'Row 3x10', pinned: true });

		await phone.sync();
		await laptop.sync();
		const before = [await phone.read('note'), await laptop.read('note')];
		await phone.sync();
		await laptop.sync();

		expect(sent.exchanges.map((e) => e.request.changes.length)).toEqual([2, 0]);
		expect(sent.exchanges[1].request.since).toBe(sent.exchanges[0].response?.nextSeq);
		expect(sent.exchanges[1].response?.changes).toEqual([]);
		expect([await phone.read('note'), await laptop.read('note')]).toEqual(before);
	});

	it('stores a change once when its answer was lost and it is sent again', async () => {
		let loseAnswer = true;
		const phone = await world.device({
			fetch: async (input, init) => {
				const response = await world.ownerFetch(input, init);
				if (!loseAnswer) return response;
				loseAnswer = false;
				throw new TypeError('The connection dropped');
			}
		});
		const pulled = recording(world.ownerFetch);
		const tablet = await world.device({ fetch: pulled.fetch });
		const id = newId();
		await phone.write('note', id, { text: 'Lunges' });

		await expect(phone.sync()).rejects.toThrow('The connection dropped');
		await phone.sync();
		await tablet.sync();

		const fromLog = pulled.exchanges[0].response?.changes.filter((c) => c.recordId === id);
		expect(fromLog?.map((c) => c.field)).toEqual(['text']);
		expect(await noteOn(phone, id)).toEqual({ id, text: 'Lunges' });
		expect(await noteOn(tablet, id)).toEqual({ id, text: 'Lunges' });
	});

	it('keeps the outbox and changes nothing when the server refuses the sync', async () => {
		const phone = await world.device({ fetch: world.fetchAs('') });
		const id = newId();
		await phone.write('note', id, { text: 'Curl 3x12' });

		await expect(phone.sync()).rejects.toMatchObject({ name: 'SyncError', status: 401 });
		expect(await noteOn(phone, id)).toEqual({ id, text: 'Curl 3x12' });
	});

	it('updates a live query when a sync brings in a change', async () => {
		const phone = await world.device();
		const laptop = await world.device();
		const id = newId();
		const seen: (Shown[] | undefined)[] = [];
		const stop = laptop.live('note').subscribe((records) => seen.push(records));
		try {
			await vi.waitFor(() => expect(seen.at(-1)).toBeDefined());
			expect(seen.at(-1)?.find((r) => r.id === id)).toBeUndefined();

			await phone.write('note', id, { text: 'Plank 60 s' });
			await phone.sync();
			await laptop.sync();

			await vi.waitFor(() =>
				expect(seen.at(-1)?.find((r) => r.id === id)).toEqual({ id, text: 'Plank 60 s' })
			);
		} finally {
			stop();
		}
	});

	it('lets a later write win over a change from a Device whose clock is far ahead', async () => {
		const laptop = await world.device({ now: () => 2_000_000_000_000 });
		const phone = await world.device({ now: () => 1_800_000_000_000 });
		const id = newId();
		await laptop.write('note', id, { text: 'from the laptop, clock a year ahead' });
		await laptop.sync();
		await phone.sync();

		await phone.write('note', id, { text: 'from the phone, after it saw the laptop' });
		await phone.sync();
		await laptop.sync();

		expect((await noteOn(laptop, id))?.text).toBe('from the phone, after it saw the laptop');
		expect((await noteOn(phone, id))?.text).toBe('from the phone, after it saw the laptop');
	});

	it('syncs a Device that gets changes of a record type it does not register', async () => {
		const exercise = { name: 'exercise', fields: ['name'] };
		const laptop = await world.device({ recordTypes: [note, exercise] });
		const phone = await world.device({ recordTypes: [note] });
		const id = newId();
		await laptop.write('exercise', newId(), { name: 'Bench Press' });
		await laptop.write('note', id, { text: 'Bench 5x5' });
		await laptop.sync();

		await phone.sync();

		expect(await noteOn(phone, id)).toEqual({ id, text: 'Bench 5x5' });
	});

	it('does not move the clock back when a later sync brings only older changes', async () => {
		const laptop = await world.device({ now: () => 2_000_000_000_000 });
		const phone = await world.device({ now: () => 1_800_000_000_000 });
		const tablet = await world.device({ now: () => 1_700_000_000_000 });
		const id = newId();
		await laptop.write('note', id, { text: 'from the laptop, clock far ahead' });
		await laptop.sync();
		await phone.sync();

		await tablet.write('note', newId(), { text: 'from the tablet, clock behind' });
		await tablet.sync();
		await phone.sync();
		await phone.write('note', id, { text: 'from the phone, written last' });
		await phone.sync();
		await laptop.sync();

		expect((await noteOn(laptop, id))?.text).toBe('from the phone, written last');
	});
});
