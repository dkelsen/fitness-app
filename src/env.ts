// Environment variables (https://svelte.dev/docs/kit/environment-variables).
// Every variable here is also listed in .env.example.
import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	E2E_ROUTES: {
		public: true,
		description:
			'"1" turns on pages that exist only for the end-to-end tests. Leave unset in production.',
		schema: (value) => value === '1'
	}
});
