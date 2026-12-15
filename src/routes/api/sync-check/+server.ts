import { json } from '@sveltejs/kit';
import { SYNC_CHECK } from '$app/env/private';
import type { RequestHandler } from './$types';

// Whether the Sync check page is on: SYNC_CHECK is a runtime server variable, and pages
// render on the Device, so the page asks here (see #lib/sync/sync-check.ts).
export const GET: RequestHandler = () =>
	json({ on: !!SYNC_CHECK }, { headers: { 'cache-control': 'no-store' } });
