// The app's sign-in, configured from the environment. Created on the first request
// under /api/auth, so the build and the health check need no auth settings.
import {
	ALLOWED_EMAIL,
	BETTER_AUTH_SECRET,
	DATABASE_URL,
	GOOGLE_CLIENT_ID,
	GOOGLE_CLIENT_SECRET,
	GOOGLE_FAKE_URL,
	ORIGIN
} from '$app/env/private';
import { createPostgresDb } from '../db/index.js';
import { createAuth, type Auth } from './auth.js';
import { redirectGoogleApis } from './google.js';

function required(name: string, value: string | undefined): string {
	if (!value) throw new Error(`${name} is not set (see .env.example)`);
	return value;
}

let auth: Auth | undefined;

export function getAuth(): Auth {
	if (auth) return auth;
	const baseURL = required('ORIGIN', ORIGIN);
	if (GOOGLE_FAKE_URL) {
		if (baseURL.startsWith('https://')) {
			throw new Error('GOOGLE_FAKE_URL is for tests only and must not be set in production');
		}
		console.warn(`TEST MODE: Google requests go to the fake Google at ${GOOGLE_FAKE_URL}`);
		redirectGoogleApis(GOOGLE_FAKE_URL);
	}
	auth = createAuth({
		db: createPostgresDb(required('DATABASE_URL', DATABASE_URL)).db,
		baseURL,
		secret: required('BETTER_AUTH_SECRET', BETTER_AUTH_SECRET),
		googleClientId: required('GOOGLE_CLIENT_ID', GOOGLE_CLIENT_ID),
		googleClientSecret: required('GOOGLE_CLIENT_SECRET', GOOGLE_CLIENT_SECRET),
		allowedEmail: required('ALLOWED_EMAIL', ALLOWED_EMAIL),
		// The tests sign in many times in a row, more than the limit allows.
		rateLimit: !GOOGLE_FAKE_URL
	});
	return auth;
}
