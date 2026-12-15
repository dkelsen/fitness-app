// Two Devices and one server: merge results that need more than one Device to see.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSyncWorld, type SyncWorld } from '../testing/sync-world.js';
import { keyBetween } from './sort-key.js';
import type { Store } from './store.js';
import { newId } from './uuid.js';

// A list stored as child records: each item has its parent's id and a sort key.
const item = { name: 'item', fields: ['parent', 'position', 'text'] };

let world: SyncWorld;

beforeAll(async () => {
	world = await createSyncWorld({ recordTypes: [item] });
});

afterAll(async () => {
	await world?.close();
});

interface Item {
	id: string;
	position: string;
	text: string;
}

/** The texts of the list `parent` on `device`, in list order: by sort key, then by id. */
async function listOn(device: Store, parent: string): Promise<string[]> {
	const items = (await device.read('item')).filter(
		(record) => record.parent === parent
	) as unknown as Item[];
	items.sort((a, b) =>
		a.position === b.position ? (a.id < b.id ? -1 : 1) : a.position < b.position ? -1 : 1
	);
	return items.map((record) => record.text);
}

describe('two Devices merge', () => {
	it('keeps both changes when one Device adds child records and the other reorders them, offline', async () => {
		const phone = await world.device();
		const laptop = await world.device();
		const list = newId();
		const [a, b, c] = [newId(), newId(), newId()];
		const keyA = keyBetween(undefined, undefined);
		const keyB = keyBetween(keyA, undefined);
		const keyC = keyBetween(keyB, undefined);
		await phone.write('item', a, { parent: list, position: keyA, text: 'A' });
		await phone.write('item', b, { parent: list, position: keyB, text: 'B' });
		await phone.write('item', c, { parent: list, position: keyC, text: 'C' });
		await phone.sync();
		await laptop.sync();

		// Offline: the phone adds D between A and B, and E at the end.
		await phone.write('item', newId(), {
			parent: list,
			position: keyBetween(keyA, keyB),
			text: 'D'
		});
		await phone.write('item', newId(), {
			parent: list,
			position: keyBetween(keyC, undefined),
			text: 'E'
		});
		// Offline: the laptop moves C to the start, and adds F between C and A.
		const movedC = keyBetween(undefined, keyA);
		await laptop.write('item', c, { position: movedC });
		await laptop.write('item', newId(), {
			parent: list,
			position: keyBetween(movedC, keyA),
			text: 'F'
		});

		await phone.sync();
		await laptop.sync();
		await phone.sync();

		expect(await listOn(phone, list)).toEqual(['C', 'F', 'A', 'D', 'B', 'E']);
		expect(await listOn(laptop, list)).toEqual(['C', 'F', 'A', 'D', 'B', 'E']);
	});

	it('lets every later change win once the Device has seen a clock far ahead', async () => {
		const laptop = await world.device({ now: () => 2_100_000_000_000 });
		let phoneNow = 1_800_000_000_000;
		const phone = await world.device({ now: () => phoneNow });
		const id = newId();
		await laptop.write('item', id, { text: 'from the laptop, clock ten years ahead' });
		await laptop.sync();
		await phone.sync();

		for (const text of ['phone, first edit', 'phone, second edit', 'phone, third edit']) {
			phoneNow += 60_000;
			await phone.write('item', id, { text });
			await phone.sync();
			await laptop.sync();

			expect((await laptop.read('item')).find((record) => record.id === id)?.text).toBe(text);
			expect((await phone.read('item')).find((record) => record.id === id)?.text).toBe(text);
		}
	});

	it('accepts a change whatever its clock, even far behind', async () => {
		const phone = await world.device({ now: () => 0 });
		const laptop = await world.device();
		const id = newId();

		await phone.write('item', id, { text: 'from a phone whose clock says 1970' });
		await phone.sync();
		await laptop.sync();

		expect((await laptop.read('item')).find((record) => record.id === id)).toEqual({
			id,
			text: 'from a phone whose clock says 1970'
		});
	});

	it('keeps a record deleted on both Devices when the other Device edited it later, offline', async () => {
		const phone = await world.device({ now: () => 1_800_000_000_000 });
		const laptop = await world.device({ now: () => 1_800_000_060_000 });
		const id = newId();
		await phone.write('item', id, { text: 'Bench', position: keyBetween(undefined, undefined) });
		await phone.sync();
		await laptop.sync();

		// Offline: the phone deletes the item, and a minute later the laptop edits its text.
		await phone.remove('item', id);
		await laptop.write('item', id, { text: 'Bench Press' });
		await laptop.sync();
		await phone.sync();
		await laptop.sync();

		expect((await phone.read('item')).find((record) => record.id === id)).toBeUndefined();
		expect((await laptop.read('item')).find((record) => record.id === id)).toBeUndefined();
	});
});
