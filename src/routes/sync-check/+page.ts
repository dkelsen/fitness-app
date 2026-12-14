// The Sync check page is on only where the server sets SYNC_CHECK (see
// #lib/sync/sync-check.ts). Elsewhere it is the normal not-found page.
import { error } from '@sveltejs/kit';
import { syncCheckOn } from '#lib/sync/sync-check.js';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }) => {
	if (!(await syncCheckOn({ fetch, storage: localStorage }))) error(404, 'Not found');
};
