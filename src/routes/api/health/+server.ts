import { json } from '@sveltejs/kit';
import { version } from '#lib/version.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = () =>
	json({ status: 'ok', version }, { headers: { 'cache-control': 'no-store' } });
