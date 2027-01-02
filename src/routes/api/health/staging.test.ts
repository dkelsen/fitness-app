import { describe, expect, it, vi } from 'vitest';
import type { RequestEvent } from './$types';
import { GET } from './+server';

vi.mock('$app/env/private', () => ({ SYNC_FRESH_START: '1' }));

describe('GET /api/health on staging', () => {
	it('says that it is staging', async () => {
		const response = await GET({} as RequestEvent);

		expect(await response.json()).toEqual({
			status: 'ok',
			version: 'test-version',
			staging: true
		});
	});
});
