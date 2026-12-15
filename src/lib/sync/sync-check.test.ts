// The Sync check page asks the server whether it is on (SYNC_CHECK). Offline, the Device
// uses the last answer it got, so the page still opens with no connection.
import { describe, expect, it } from 'vitest';
import { syncCheckOn } from './sync-check.js';

/** A server that answers GET /api/sync-check with `on`, or fails like a lost connection. */
function server() {
	let answer: boolean | 'offline' | 500 = 'offline';
	const urls: string[] = [];
	return {
		urls,
		answers: (value: typeof answer) => {
			answer = value;
		},
		fetch: (url: string) => {
			urls.push(url);
			if (answer === 'offline') return Promise.reject(new TypeError('Failed to fetch'));
			if (answer === 500) return Promise.resolve(new Response('oops', { status: 500 }));
			return Promise.resolve(Response.json({ on: answer }));
		}
	};
}

/** localStorage, in memory: one per Device. */
function memoryStorage() {
	const items = new Map<string, string>();
	return {
		getItem: (key: string) => items.get(key) ?? null,
		setItem: (key: string, value: string) => void items.set(key, value)
	};
}

describe('syncCheckOn', () => {
	it('asks the server at /api/sync-check and is on when the server says so', async () => {
		const { fetch, answers, urls } = server();
		answers(true);

		expect(await syncCheckOn({ fetch, storage: memoryStorage() })).toBe(true);
		expect(urls).toEqual(['/api/sync-check']);
	});

	it('is off when the server says so', async () => {
		const { fetch, answers } = server();
		answers(false);

		expect(await syncCheckOn({ fetch, storage: memoryStorage() })).toBe(false);
	});

	it('is off when the server answers something other than on: true', async () => {
		const storage = memoryStorage();
		const fetch = () => Promise.resolve(Response.json({ on: 'yes' }));

		expect(await syncCheckOn({ fetch, storage })).toBe(false);
	});

	it('offline, uses the last answer of the server', async () => {
		const { fetch, answers } = server();
		const storage = memoryStorage();
		answers(true);
		await syncCheckOn({ fetch, storage });

		answers('offline');

		expect(await syncCheckOn({ fetch, storage })).toBe(true);
	});

	it('offline, is off once the server has said off, after an earlier on', async () => {
		const { fetch, answers } = server();
		const storage = memoryStorage();
		answers(true);
		await syncCheckOn({ fetch, storage });
		answers(false);
		await syncCheckOn({ fetch, storage });

		answers('offline');

		expect(await syncCheckOn({ fetch, storage })).toBe(false);
	});

	it('offline, is off when the server never answered', async () => {
		const { fetch } = server();

		expect(await syncCheckOn({ fetch, storage: memoryStorage() })).toBe(false);
	});

	it('uses the last answer when the server fails, and keeps it', async () => {
		const { fetch, answers } = server();
		const storage = memoryStorage();
		answers(true);
		await syncCheckOn({ fetch, storage });

		answers(500);
		expect(await syncCheckOn({ fetch, storage })).toBe(true);
		answers('offline');
		expect(await syncCheckOn({ fetch, storage })).toBe(true);
	});

	it('keeps the answer apart from other Devices', async () => {
		const { fetch, answers } = server();
		answers(true);
		await syncCheckOn({ fetch, storage: memoryStorage() });

		answers('offline');

		expect(await syncCheckOn({ fetch, storage: memoryStorage() })).toBe(false);
	});
});
