// Large outboxes and large logs: sync goes in rounds, and saves its progress after each.
// Each describe has its own world, so the page counts don't depend on other tests.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSyncWorld, recording, type SyncWorld } from '../testing/sync-world.js';
import type { Store } from './store.js';
import { MAX_REQUEST_BYTES } from './protocol.js';
import { newId } from './uuid.js';

// Ten fields, so each write makes ten changes and a big log is quick to write.
const FIELDS = Array.from({ length: 10 }, (_, i) => `f${i}`);
const row = { name: 'row', fields: FIELDS };

// Writing and syncing thousands of changes on fake-indexeddb takes seconds.
const SLOW = 30_000;

/** Writes `count` rows on `device`, ten changes each. Returns their ids. */
async function writeRows(device: Store, count: number, label: string): Promise<string[]> {
	const ids = Array.from({ length: count }, () => newId());
	for (const [i, id] of ids.entries()) {
		await device.write('row', id, Object.fromEntries(FIELDS.map((f) => [f, `${label} ${i} ${f}`])));
	}
	return ids;
}

/** Whether `device` shows every row in `ids` with all its fields as `writeRows` wrote them. */
async function showsAll(device: Store, ids: string[], label: string) {
	const shown = new Map((await device.read('row')).map((r) => [r.id, r]));
	return ids.every((id, i) => FIELDS.every((f) => shown.get(id)?.[f] === `${label} ${i} ${f}`));
}

describe('sync in rounds', () => {
	let world: SyncWorld;

	beforeAll(async () => {
		world = await createSyncWorld({ recordTypes: [row] });
	});

	afterAll(async () => {
		await world?.close();
	});

	it(
		'sends an outbox of more than 500 changes in several requests',
		async () => {
			const sent = recording(world.ownerFetch);
			const phone = await world.device({ fetch: sent.fetch });
			const laptop = await world.device();
			const ids = await writeRows(phone, 120, 'outbox');

			await phone.sync();
			await laptop.sync();

			expect(sent.exchanges.map((e) => e.request.changes.length)).toEqual([500, 500, 200]);
			expect(await showsAll(laptop, ids, 'outbox')).toBe(true);
			// Everything went up: the next sync sends nothing.
			await phone.sync();
			expect(sent.exchanges.at(-1)?.request.changes).toEqual([]);
		},
		SLOW
	);

	it(
		'sends an outbox of exactly 500 changes in one request',
		async () => {
			const sent = recording(world.ownerFetch);
			const phone = await world.device({ fetch: sent.fetch });
			// Caught up first, so this sync has nothing to pull but its own changes.
			await phone.sync();
			sent.exchanges.length = 0;
			await writeRows(phone, 50, 'exactly 500');

			await phone.sync();

			expect(sent.exchanges.map((e) => e.request.changes.length)).toEqual([500]);
		},
		SLOW
	);

	it(
		'sends large values in several requests, each body under the server limit of 512 KB',
		async () => {
			const sent = recording(world.ownerFetch);
			const phone = await world.device({ fetch: sent.fetch });
			const laptop = await world.device();
			// 3 rows of 10 values of 60,000 characters: about 1.8 MB of changes.
			const big = (i: number, f: string) => `${i} ${f} `.padEnd(60_000, 'x');
			const ids = [newId(), newId(), newId()];
			for (const [i, id] of ids.entries()) {
				await phone.write('row', id, Object.fromEntries(FIELDS.map((f) => [f, big(i, f)])));
			}

			await phone.sync();
			await laptop.sync();

			const bodies = sent.exchanges.map((e) => new TextEncoder().encode(JSON.stringify(e.request)));
			expect(bodies.length).toBeGreaterThan(1);
			for (const body of bodies) {
				expect(body.length).toBeLessThan(512 * 1024);
				expect(body.length).toBeLessThanOrEqual(MAX_REQUEST_BYTES);
			}
			expect(sent.exchanges.flatMap((e) => e.request.changes)).toHaveLength(30);
			const shown = new Map((await laptop.read('row')).map((r) => [r.id, r]));
			expect(ids.every((id, i) => FIELDS.every((f) => shown.get(id)?.[f] === big(i, f)))).toBe(
				true
			);
		},
		SLOW
	);
});

describe('catch-up in pages', () => {
	let world: SyncWorld;
	/** The rows the first Device wrote and synced: 3500 changes on the server. */
	let logged: string[];

	beforeAll(async () => {
		world = await createSyncWorld({ recordTypes: [row] });
		const phone = await world.device();
		logged = await writeRows(phone, 350, 'logged');
		await phone.sync();
	}, SLOW);

	afterAll(async () => {
		await world?.close();
	});

	it(
		'catches a new Device up on a few thousand changes in pages',
		async () => {
			const pulled = recording(world.ownerFetch);
			const laptop = await world.device({ fetch: pulled.fetch });

			await laptop.sync();

			const pages = pulled.exchanges.map((e) => e.response!);
			expect(pages.map((p) => p.changes.length)).toEqual([1000, 1000, 1000, 500]);
			expect(pages.map((p) => p.more)).toEqual([true, true, true, false]);
			expect(pulled.exchanges.map((e) => e.request.since)).toEqual([
				0,
				...pages.slice(0, -1).map((p) => p.nextSeq)
			]);
			expect(await showsAll(laptop, logged, 'logged')).toBe(true);
		},
		SLOW
	);

	it(
		'continues a catch-up stopped part way from the saved seq',
		async () => {
			let requests = 0;
			const pulled = recording(async (input, init) => {
				requests += 1;
				// The connection drops at the third request.
				if (requests === 3) throw new TypeError('The connection dropped');
				return world.ownerFetch(input, init);
			});
			const laptop = await world.device({ fetch: pulled.fetch });

			await expect(laptop.sync()).rejects.toThrow('The connection dropped');
			const beforeStop = pulled.exchanges.map((e) => e.response!);
			expect(await showsAll(laptop, logged, 'logged')).toBe(false);
			await laptop.sync();

			expect(beforeStop).toHaveLength(2);
			expect(beforeStop[1].nextSeq).toBeGreaterThan(beforeStop[0].nextSeq);
			expect(pulled.exchanges[2].request.since).toBe(beforeStop[1].nextSeq);
			expect(await showsAll(laptop, logged, 'logged')).toBe(true);
		},
		SLOW
	);

	it(
		'counts the changes pulled so far during a catch-up, and stops counting after it',
		async () => {
			const laptop = await world.device();
			const counts: (number | undefined)[] = [];
			const stop = laptop.pulling.subscribe((count) => counts.push(count));
			try {
				await laptop.sync();
			} finally {
				stop();
			}

			expect(counts).toEqual([undefined, 0, 1000, 2000, 3000, 3500, undefined]);
		},
		SLOW
	);

	it(
		'stops counting when a catch-up stops part way',
		async () => {
			let requests = 0;
			const laptop = await world.device({
				fetch: async (input, init) => {
					requests += 1;
					if (requests === 2) throw new TypeError('The connection dropped');
					return world.ownerFetch(input, init);
				}
			});
			const counts: (number | undefined)[] = [];
			const stop = laptop.pulling.subscribe((count) => counts.push(count));
			try {
				await expect(laptop.sync()).rejects.toThrow('The connection dropped');
				// The next sync counts again from 0.
				await laptop.sync();
			} finally {
				stop();
			}

			expect(counts).toEqual([undefined, 0, 1000, undefined, 0, 1000, 2000, 2500, undefined]);
		},
		SLOW
	);

	// Last in this describe: it adds to the log that the tests above count.
	it(
		'sends each waiting change once while a new Device with a large outbox catches up',
		async () => {
			const sent = recording(world.ownerFetch);
			const laptop = await world.device({ fetch: sent.fetch });
			// Written before the first sign-in: 600 changes wait while 3500 are to pull.
			// 4100 changes in the log at the end: five pages.
			const ids = await writeRows(laptop, 60, 'waiting');

			await laptop.sync();

			const sentIds = sent.exchanges.flatMap((e) => e.request.changes.map((c) => c.changeId));
			expect(sent.exchanges.map((e) => e.request.changes.length)).toEqual([500, 100, 0, 0, 0]);
			expect(new Set(sentIds).size).toBe(600);
			const tablet = await world.device();
			await tablet.sync();
			expect(await showsAll(tablet, ids, 'waiting')).toBe(true);
			expect(await showsAll(laptop, logged, 'logged')).toBe(true);
		},
		SLOW
	);
});
