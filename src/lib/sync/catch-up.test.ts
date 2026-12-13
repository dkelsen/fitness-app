// Large outboxes and large logs: sync goes in rounds, and saves its progress after each.
// Its own world, so the other test files' changes don't change the page counts here.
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

/** Writes `count` notes on `device`, two changes each. Returns their ids. */
async function writeNotes(device: Store, count: number, label: string): Promise<string[]> {
	const ids = Array.from({ length: count }, () => newId());
	for (const [i, id] of ids.entries()) {
		await device.write('note', id, { text: `${label} ${i}`, pinned: i % 2 === 0 });
	}
	return ids;
}

describe('sync in rounds', () => {
	it('sends an outbox of more than 500 changes in several requests', async () => {
		const sent = recording(world.ownerFetch);
		const phone = await world.device({ fetch: sent.fetch });
		const laptop = await world.device();
		const ids = await writeNotes(phone, 600, 'outbox');

		await phone.sync();
		await laptop.sync();

		expect(sent.exchanges.map((e) => e.request.changes.length)).toEqual([500, 500, 200]);
		const onLaptop = new Map((await laptop.read('note')).map((r) => [r.id, r.text]));
		expect(ids.map((id) => onLaptop.get(id))).toEqual(ids.map((_, i) => `outbox ${i}`));
		// Everything went up: the next sync sends nothing.
		await phone.sync();
		expect(sent.exchanges.at(-1)?.request.changes).toEqual([]);
	});
});
