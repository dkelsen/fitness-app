import { defineConfig } from 'vitest/config';
import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';

// The short commit SHA in production builds; "dev" when APP_VERSION is not set.
const appVersion = process.env.APP_VERSION || 'dev';
// When the app was built, as an ISO date. The Dockerfile sets APP_BUILD_DATE; otherwise now.
const appBuildDate = process.env.APP_BUILD_DATE || new Date().toISOString();
// Only the end-to-end tests build with E2E_BUILD=1 (see playwright.config.ts). It turns on
// the test switches: the fake Google and the test-only pages. Every other build, the
// production image included, leaves them out, whatever the environment says when it runs.
const e2eBuild = process.env.E2E_BUILD === '1';
// migrations.test.ts fails while a PR changes the schema and the human has not made the
// migration yet. It runs only in `pnpm test:migrations`, so that failure does not stop
// the unit tests, mutation testing or the Stop hook.
const migrationTests = 'src/lib/server/db/migrations.test.ts';
const onlyMigrations = process.env.TEST_MIGRATIONS === '1';

export default defineConfig({
	define: {
		__APP_VERSION__: JSON.stringify(appVersion),
		__APP_BUILD_DATE__: JSON.stringify(appBuildDate),
		__E2E_BUILD__: JSON.stringify(e2eBuild)
	},
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			// The service worker serves the shell rendered at / for every page, so its links
			// to the app's files must be root-relative, not relative to the page.
			paths: { relative: false },
			// BUILD_DIR lets the e2e tests build extra versions next to the main build.
			adapter: adapter({ out: process.env.BUILD_DIR || 'build' })
		})
	],
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				// Tests see a fixed version, and run as a production build.
				define: { __APP_VERSION__: JSON.stringify('test-version'), __E2E_BUILD__: 'false' },
				test: {
					name: 'server',
					environment: 'node',
					include: onlyMigrations
						? [migrationTests]
						: ['src/**/*.{test,spec}.{js,ts}', 'scripts/**/*.{test,spec}.{js,ts}'],
					exclude: [
						'src/**/*.svelte.{test,spec}.{js,ts}',
						...(onlyMigrations ? [] : [migrationTests])
					]
				}
			}
		]
	}
});
