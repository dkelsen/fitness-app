// The app's sync handler, configured from the environment. Created on the first request
// to /api/sync. It shares the database and the sign-in with /api/auth.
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
		// Staging only: production never sets it, so a Device there stops on a new change log ID.
		freshStart: !!SYNC_FRESH_START
	});
	return handler;
}
