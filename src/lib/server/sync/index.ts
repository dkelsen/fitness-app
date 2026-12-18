import { ALLOWED_EMAIL, SYNC_FRESH_START } from '$app/env/private';
import { getAuth } from '../auth/index.js';
import { getDb } from '../db/app-db.js';
import { createSyncHandler } from './sync.js';

let handler: ((request: Request) => Promise<Response>) | undefined;

export function getSyncHandler(): (request: Request) => Promise<Response> {
	if (handler) return handler;
	if (!ALLOWED_EMAIL) throw new Error('ALLOWED_EMAIL is not set (see .env.example)');
	handler = createSyncHandler({
		db: getDb(),
		auth: getAuth(),
		allowedEmail: ALLOWED_EMAIL,
		freshStart: !!SYNC_FRESH_START
	});
	return handler;
}
