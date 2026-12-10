import { defineConfig } from 'vitest/config';
import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';

// The short commit SHA in production builds; "dev" when APP_VERSION is not set.
const appVersion = process.env.APP_VERSION || 'dev';
// When the app was built, as an ISO date. The Dockerfile sets APP_BUILD_DATE; otherwise now.
const appBuildDate = process.env.APP_BUILD_DATE || new Date().toISOString();

export default defineConfig({
	define: {
		__APP_VERSION__: JSON.stringify(appVersion),
		__APP_BUILD_DATE__: JSON.stringify(appBuildDate)
	},
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter()
		})
	],
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				// Tests see a fixed version, whatever the environment sets.
				define: { __APP_VERSION__: JSON.stringify('test-version') },
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			}
		]
	}
});
