import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSyncWorld, recording, type SyncWorld } from '../testing/sync-world.js';
import type { Store } from './store.js';
import { newId } from './uuid.js';

const note = { name: 'note', fields: ['text', 'pinned'] };

let world: SyncWorld;

beforeAll(async () => {
	world = await createSyncWorld({ recordTypes: [note] });
});

afterAll(async () => {
	await world?.close();
});

async function notesOn(device: Store, ids: string[]) {
	return (await device.read('note')).filter((record) => ids.includes(record.id));
}

describe('a backup restore', () => {
	it('gets back the changes the restore dropped, and both Devices end with the same data', async () => {
		const phone = await world.device();
		const laptop = await world.device();
		const [a, b, c, d] = [newId(), newId(), newId(), newId()].sort();
		await phone.write('note', a, { text: 'before the backup' });
		await phone.sync();
		await laptop.sync();
		const backup = await world.backup();

		await phone.write('note', b, { text: 'from the phone, after the backup' });
		await phone.sync();
		await laptop.write('note', c, { text: 'from the laptop, after the backup', pinned: true });
		await laptop.sync();
		await world.restore(backup);
		const tablet = await world.device();
		await tablet.write('note', d, { text: 'from the tablet, after the restore' });
		await tablet.sync();

		await phone.sync();
		await laptop.sync();
		await phone.sync();

		const expected = [
			{ id: a, text: 'before the backup' },
			{ id: b, text: 'from the phone, after the backup' },
			{ id: c, text: 'from the laptop, after the backup', pinned: true },
			{ id: d, text: 'from the tablet, after the restore' }
		];
		expect(await notesOn(phone, [a, b, c, d])).toEqual(expected);
		expect(await notesOn(laptop, [a, b, c, d])).toEqual(expected);
		const fresh = await world.device();
		await fresh.sync();
		expect(await notesOn(fresh, [a, b, c, d])).toEqual(expected);
	});

	it('sends the whole log once, from the start, in the sync that sees a new restore number', async () => {
		const sent = recording(world.ownerFetch);
		const phone = await world.device({ fetch: sent.fetch });
		const other = await world.device();
		const [mine, theirs] = [newId(), newId()];
		await phone.write('note', mine, { text: 'mine' });
		await other.write('note', theirs, { text: 'theirs' });
		await other.sync();
		await phone.sync();
		await world.restore(await world.backup());

		await phone.sync();
		await phone.sync();

		const [first, , resent, next] = sent.exchanges;
		const requests = sent.exchanges.map((e) => e.request);
		expect(requests.map((request) => request.since)).toEqual([
			0,
			first.response?.nextSeq,
			0,
			resent.response?.nextSeq
		]);
		expect(requests[1].changes).toEqual([]);
		const log = first.response?.changes.map((change) => ({ ...change, seq: undefined })) ?? [];
		const byId = (x: { changeId: string }, y: { changeId: string }) =>
			x.changeId.localeCompare(y.changeId);
		expect([...resent.request.changes].sort(byId)).toEqual(log.sort(byId));
		expect(log.map((change) => change.recordId)).toEqual(expect.arrayContaining([mine, theirs]));
		expect(next.request.changes).toEqual([]);
	});

	it('deletes nothing from a Device when the restore number changes, even when sending again fails', async () => {
		let reach = Infinity;
		const phone = await world.device({
			fetch: (input, init) => {
				if (reach <= 0) return Promise.reject(new TypeError('Offline'));
				reach -= 1;
				return world.ownerFetch(input, init);
			}
		});
		const backup = await world.backup();
		const [kept, removed, waiting] = [newId(), newId(), newId()].sort();
		await phone.write('note', kept, { text: 'synced', pinned: true });
		await phone.write('note', removed, { text: 'deleted' });
		await phone.remove('note', removed);
		await phone.sync();
		await world.restore(backup);
		await phone.write('note', waiting, { text: 'waiting' });
		const before = await notesOn(phone, [kept, removed, waiting]);

		reach = 1;
		await expect(phone.sync()).rejects.toThrow('Offline');

		expect(before).toEqual([
			{ id: kept, text: 'synced', pinned: true },
			{ id: waiting, text: 'waiting' }
		]);
		expect(await notesOn(phone, [kept, removed, waiting])).toEqual(before);
		reach = Infinity;
		await phone.sync();
		expect(await notesOn(phone, [kept, removed, waiting])).toEqual(before);
		const fresh = await world.device();
		await fresh.sync();
		expect(await notesOn(fresh, [kept, removed, waiting])).toEqual(before);
	});
});

describe('a backup restore with a large log', () => {
	const FIELDS = Array.from({ length: 10 }, (_, i) => `f${i}`);
	const row = { name: 'row', fields: FIELDS };
	const SLOW = 30_000;
	let big: SyncWorld;

	beforeAll(async () => {
		big = await createSyncWorld({ recordTypes: [row] });
	});

	afterAll(async () => {
		await big?.close();
	});

	async function writeRows(device: Store, count: number, label: string): Promise<string[]> {
		const ids = Array.from({ length: count }, () => newId());
		for (const [i, id] of ids.entries()) {
			await device.write(
				'row',
				id,
				Object.fromEntries(FIELDS.map((f) => [f, `${label} ${i} ${f}`]))
			);
		}
		return ids;
	}

	async function showsAll(device: Store, ids: string[], label: string) {
		const shown = new Map((await device.read('row')).map((r) => [r.id, r]));
		return ids.every((id, i) => FIELDS.every((f) => shown.get(id)?.[f] === `${label} ${i} ${f}`));
	}

	it(
		'sends a log of more than 500 changes again in requests of at most 500, in one sync',
		async () => {
			const sent = recording(big.ownerFetch);
			const phone = await big.device({ fetch: sent.fetch });
			await phone.sync();
			const backup = await big.backup();
			const ids = await writeRows(phone, 120, 'lost');
			await phone.sync();
			await big.restore(backup);
			sent.exchanges.length = 0;

			await phone.sync();

			const requests = sent.exchanges.map((e) => e.request);
			expect(requests.map((r) => r.changes.length)).toEqual([0, 500, 500, 200]);
			expect(requests[1].since).toBe(0);
			expect(sent.exchanges.at(-1)?.response?.more).toBe(false);
			const fresh = await big.device();
			await fresh.sync();
			expect(await showsAll(fresh, ids, 'lost')).toBe(true);
		},
		SLOW
	);

	it(
		'sends again in the same sync the changes an earlier round sent, when the restore comes between rounds',
		async () => {
			let restoreAfterNext: (() => Promise<void>) | undefined;
			const phone = await big.device({
				fetch: async (input, init) => {
					const response = await big.ownerFetch(input, init);
					const restore = restoreAfterNext;
					restoreAfterNext = undefined;
					await restore?.();
					return response;
				}
			});
			const before = await writeRows(phone, 60, 'before');
			await phone.sync();
			const backup = await big.backup();
			const after = await writeRows(phone, 120, 'after');
			restoreAfterNext = () => big.restore(backup);

			await phone.sync();

			const fresh = await big.device();
			await fresh.sync();
			expect(await showsAll(fresh, before, 'before')).toBe(true);
			expect(await showsAll(fresh, after, 'after')).toBe(true);
		},
		SLOW
	);
});
