import { json } from '@sveltejs/kit';
import { SYNC_FRESH_START } from '$app/env/private';
import { version } from '#lib/version.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = () =>
	json(
		{ status: 'ok', version, ...(SYNC_FRESH_START && { staging: true }) },
		{ headers: { 'cache-control': 'no-store' } }
	);
