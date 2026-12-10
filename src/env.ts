// Environment variables (https://svelte.dev/docs/kit/environment-variables).
// Every variable here is also listed in .env.example.
//
// The server variables are read when the app runs, not when it is built, so one image
// works everywhere. They are optional here because the build has none of them: the code
// that needs one checks it (see src/lib/server/auth/index.ts).
import { defineEnvVars } from '@sveltejs/kit/env';

const optional = (value: string | undefined) => value || undefined;

export const variables = defineEnvVars({
	E2E_ROUTES: {
		public: true,
		description:
			'"1" turns on pages that exist only for the end-to-end tests. Leave unset in production.',
		schema: (value) => value === '1'
	},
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
		description: 'A long random string that signs sessions.',
		schema: optional
	},
	GOOGLE_FAKE_URL: {
		description:
			'Tests only: the URL of a fake Google that gets the server-side Google requests. Never set it in production.',
		schema: optional
	}
});
