import { vi } from 'vitest';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);
const realFetch = globalThis.fetch;

vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
	const url = new URL(input instanceof Request ? input.url : String(input));
	if (!LOCAL_HOSTS.has(url.hostname)) {
		return Promise.reject(new Error(`No test reaches the internet: ${url.origin}`));
	}
	return realFetch(input, init);
});
