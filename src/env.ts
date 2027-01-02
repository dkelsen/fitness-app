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
	SYNC_FRESH_START: {
		description:
			'Lets a Device start fresh when it sees a new change log ID, as after a staging database reset, when set, for example to 1. Staging only: production never sets it, so a Device there stops syncing instead and deletes nothing. Settings there also offers "Load sample training".',
		schema: optional
	},
	GOOGLE_FAKE_URL: {
		description:
			'Tests only: the URL of a fake Google that gets the server-side Google requests. Only the end-to-end build (E2E_BUILD=1) reads it; production ignores it.',
		schema: optional
	}
});
