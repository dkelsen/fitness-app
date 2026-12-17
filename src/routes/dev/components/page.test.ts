// The component gallery is a 404 in a production build, and opens in `vite dev`.
import { afterEach, describe, expect, it, vi } from 'vitest';

async function loadWith(dev: boolean) {
	vi.resetModules();
	vi.doMock('$app/env', () => ({ dev, browser: true, building: false, version: 'x' }));
	const { load } = await import('./+page.js');
	return load;
}

afterEach(() => {
	vi.doUnmock('$app/env');
});

describe('/dev/components', () => {
	it('is not found in a production build', async () => {
		const load = await loadWith(false);
		expect(() => load()).toThrow(expect.objectContaining({ status: 404 }));
	});

	it('opens in vite dev', async () => {
		const load = await loadWith(true);
		expect(() => load()).not.toThrow();
	});
});
