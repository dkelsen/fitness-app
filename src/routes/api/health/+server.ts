import { json } from '@sveltejs/kit';
import { version } from '#lib/version.js';
import type { RequestHandler } from './$types';

// The Docker health check. Answers 200 and the version while the server is up.
export const GET: RequestHandler = () =>
	json({ status: 'ok', version }, { headers: { 'cache-control': 'no-store' } });
