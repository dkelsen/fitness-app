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

/**
 * The fake Google's URL in the end-to-end test build. Always undefined in any other
 * build: the check against __E2E_BUILD__ is fixed at build time, so the production image
 * ignores GOOGLE_FAKE_URL even when it is set.
 */
const googleFakeUrl = __E2E_BUILD__ ? GOOGLE_FAKE_URL : undefined;

let auth: Auth | undefined;

export function getAuth(): Auth {
	if (auth) return auth;
	const baseURL = required('ORIGIN', ORIGIN);
	if (googleFakeUrl) {
		console.warn(`TEST MODE: Google requests go to the fake Google at ${googleFakeUrl}`);
		redirectGoogleApis(googleFakeUrl);
	}
	auth = createAuth({
		db: createPostgresDb(required('DATABASE_URL', DATABASE_URL)).db,
		baseURL,
		secret: required('BETTER_AUTH_SECRET', BETTER_AUTH_SECRET),
		googleClientId: required('GOOGLE_CLIENT_ID', GOOGLE_CLIENT_ID),
		googleClientSecret: required('GOOGLE_CLIENT_SECRET', GOOGLE_CLIENT_SECRET),
		allowedEmail: required('ALLOWED_EMAIL', ALLOWED_EMAIL),
		// Rate limiting is off only with the fake Google, in the end-to-end tests: they sign
		// in many times in a row, more than the limit allows. Production always has it on.
		rateLimit: !googleFakeUrl
	});
	return auth;
}
