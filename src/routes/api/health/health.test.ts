import { describe, expect, it } from 'vitest';
import type { RequestEvent } from './$types';
import { GET } from './+server';

describe('GET /api/health', () => {
	it('returns 200 and the version the app was built with', async () => {
		const response = await GET({} as RequestEvent);

		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ status: 'ok', version: 'test-version' });
	});
});
