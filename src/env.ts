// Environment variables (https://svelte.dev/docs/kit/environment-variables).
// Every variable here must also be in .env.example and set by scripts/setup.sh (some on
// staging only); scripts/setup.test.ts fails if one is missing.
//
// The server variables are read when the app runs, not when it is built, so one image
// works everywhere. They are optional here because the build has none of them: the code
// that needs one checks it (see src/lib/server/auth/index.ts).
import { defineEnvVars } from '@sveltejs/kit/env';

const optional = (value: string | undefined) => value || undefined;

export const variables = defineEnvVars({
	ORIGIN: {
		description: 'The public URL of the app, with no trailing slash.',
		schema: optional
	},
	ALLOWED_EMAIL: {
		description: 'The one Google account that can sign in. Capitals do not matter.',
		schema: optional
	},
	DATABASE_URL: { description: 'The Postgres connection URL.', schema: optional },
	GOOGLE_CLIENT_ID: { description: 'The client ID of the Google OAuth client.', schema: optional },
	GOOGLE_CLIENT_SECRET: {
		description: 'The client secret of the Google OAuth client.',
		schema: optional
	},
	BETTER_AUTH_SECRET: {
		description: 'A long random string that signs auth sessions.',
		schema: optional
	},
	SYNC_CHECK: {
		description:
			'Turns on the Sync check page (/sync-check) when set, for example to 1. Staging and the end-to-end build only: production never sets it.',
		schema: optional
	},
	SYNC_FRESH_START: {
		description:
			'Lets a Device start fresh when the change log gets a new log ID, as after a staging database reset, when set, for example to 1. Staging only: production never sets it, so a Device there stops syncing instead and deletes nothing.',
		schema: optional
	},
	GOOGLE_FAKE_URL: {
		description:
			'Tests only: the URL of a fake Google that gets the server-side Google requests. Only the end-to-end build (E2E_BUILD=1) reads it; production ignores it.',
		schema: optional
	}
});
