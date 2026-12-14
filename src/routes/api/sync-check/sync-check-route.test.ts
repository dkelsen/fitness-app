import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RequestEvent } from './$types';

const env = vi.hoisted(() => ({ SYNC_CHECK: undefined as string | undefined }));
vi.mock('$app/env/private', () => ({
	get SYNC_CHECK() {
		return env.SYNC_CHECK;
	}
}));

const { GET } = await import('./+server');

afterEach(() => {
	env.SYNC_CHECK = undefined;
});

describe('GET /api/sync-check', () => {
	it('says the Sync check page is on when SYNC_CHECK is set', async () => {
		env.SYNC_CHECK = '1';

		const response = await GET({} as RequestEvent);

		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ on: true });
	});

	it('says it is off when SYNC_CHECK is not set', async () => {
		const response = await GET({} as RequestEvent);

		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ on: false });
	});

	it('is never cached, so a changed setting shows on the next request', async () => {
		const response = await GET({} as RequestEvent);

		expect(response.headers.get('cache-control')).toBe('no-store');
	});
});
