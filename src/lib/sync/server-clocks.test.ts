// Clocks a Device pulls from the server. The server checks the shape of every clock it is
// sent, but a Device must not trust that: a clock that is not well formed must never win a
// field, and must never stop the Device's own changes from being well formed.
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { get } from 'svelte/store';
import { describe, expect, it } from 'vitest';
import { autoSync } from './auto-sync.js';
import { CLOCK_PATTERN, formatClock } from './clock.js';
import type { LoggedChange, SyncRequest, SyncResponse } from './protocol.js';
import { openStore, type RecordType } from './store.js';
import { newId } from './uuid.js';

const note: RecordType = { name: 'note', fields: ['text'] };
const OTHER_DEVICE = '0193b3a0-0000-7000-8000-000000000002';
const NOW = 1_800_000_000_000;

/**
 * A server that answers the first sync with `pulled` and later syncs with nothing, and
 * keeps every request it got.
 */
function fakeServer(pulled: LoggedChange[]) {
	const sent: SyncRequest[] = [];
	const fetch = (_url: string, init?: RequestInit) => {
		const request = JSON.parse(init?.body as string) as SyncRequest;
		sent.push(request);
		const answer: SyncResponse = {
			changes: request.since === 0 ? pulled : [],
			nextSeq: pulled.length,
			more: false,
			restoreNumber: 0,
			changeLogId: '0193b3a0-0000-7000-8000-0000000010a0',
			freshStart: false
		};
		return Promise.resolve(Response.json(answer));
	};
	return { fetch, sent };
}

function pulledChange(recordId: string, value: unknown, clock: string): LoggedChange {
	return {
		seq: 1,
		changeId: newId(NOW),
		deviceId: OTHER_DEVICE,
		recordType: 'note',
		recordId,
		field: 'text',
		value,
		clock
	};
}

// Each one sorts after every well-formed clock of today, or can't be read as a clock at all.
const badClocks = [
	['a wall time without its leading zeros', `1800000000000:0000:${OTHER_DEVICE}`],
	['a counter in upper case', `001800000000000:FFFF:${OTHER_DEVICE}`],
	['text that is no clock', 'zzz'],
	['an empty clock', '']
];

/** Timers that never fire: the test runs each sync itself. */
const noTimers = {
	setTimeout: () => undefined,
	clearTimeout: () => {},
	setInterval: () => undefined,
	clearInterval: () => {}
};

describe('a clock pulled from the server that is not well formed', () => {
	it.each(badClocks)(
		'stops the sync with an error and merges nothing of the answer: %s',
		async (_name, clock) => {
			const id = newId(NOW);
			const server = fakeServer([pulledChange(id, 'from the server', clock)]);
			const store = await openStore({
				indexedDB: new IDBFactory(),
				IDBKeyRange,
				recordTypes: [note],
				fetch: server.fetch,
				now: () => NOW
			});
			const device = autoSync(store, { signedIn: () => true, timers: noTimers });

			await device.sync();

			expect(get(device.syncState)).toBe('error');
			expect(await device.read('note')).toEqual([]);
			await device.write('note', id, { text: 'written on the Device, later' });
			expect(await device.read('note')).toEqual([{ id, text: 'written on the Device, later' }]);
			device.close();
		}
	);

	it.each(badClocks)(
		'keeps the clocks of the next changes well formed, so the server takes them: %s',
		async (_name, clock) => {
			const server = fakeServer([pulledChange(newId(NOW), 'from the server', clock)]);
			const store = await openStore({
				indexedDB: new IDBFactory(),
				IDBKeyRange,
				recordTypes: [note],
				fetch: server.fetch,
				now: () => NOW
			});
			const device = autoSync(store, { signedIn: () => true, timers: noTimers });
			await device.sync();

			await device.write('note', newId(NOW), { text: 'first' });
			await device.write('note', newId(NOW), { text: 'second' });
			await device.sync();

			expect(get(device.syncState)).toBe('error');
			const clocks = server.sent.at(-1)?.changes.map((change) => change.clock);
			expect(clocks).toHaveLength(2);
			for (const made of clocks ?? []) expect(made).toMatch(CLOCK_PATTERN);
			device.close();
		}
	);
});

describe('a change pulled from the server whose clock is of another Device', () => {
	it('stops the sync with an error and merges nothing of the answer', async () => {
		const id = newId(NOW);
		const mismatched = pulledChange(id, 'from the server', formatClock(NOW, 0, newId(NOW)));
		const server = fakeServer([mismatched]);
		const store = await openStore({
			indexedDB: new IDBFactory(),
			IDBKeyRange,
			recordTypes: [note],
			fetch: server.fetch,
			now: () => NOW
		});
		const device = autoSync(store, { signedIn: () => true, timers: noTimers });

		await device.sync();

		expect(get(device.syncState)).toBe('error');
		expect(await device.read('note')).toEqual([]);
		// The next sync asks again from the start: the answer was not taken.
		await device.sync();
		expect(server.sent.map((request) => request.since)).toEqual([0, 0]);
		device.close();
	});
});
