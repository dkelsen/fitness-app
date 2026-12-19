import {
	ALLOWED_EMAIL,
	BETTER_AUTH_SECRET,
	GOOGLE_CLIENT_ID,
	GOOGLE_CLIENT_SECRET,
	GOOGLE_FAKE_URL,
	ORIGIN
} from '$app/env/private';
import { getDb } from '../db/app-db.js';
import { createAuth, type Auth } from './auth.js';
import { redirectGoogleApis } from './google.js';

function required(name: string, value: string | undefined): string {
	if (!value) throw new Error(`${name} is not set (see .env.example)`);
	return value;
}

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
		db: getDb(),
		baseURL,
		secret: required('BETTER_AUTH_SECRET', BETTER_AUTH_SECRET),
		googleClientId: required('GOOGLE_CLIENT_ID', GOOGLE_CLIENT_ID),
		googleClientSecret: required('GOOGLE_CLIENT_SECRET', GOOGLE_CLIENT_SECRET),
		allowedEmail: required('ALLOWED_EMAIL', ALLOWED_EMAIL),
		rateLimit: !googleFakeUrl
	});
	return auth;
}
