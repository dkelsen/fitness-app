import { defineConfig } from 'vitest/config';
import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { quickpickle } from 'quickpickle';
import { playwright } from '@vitest/browser-playwright';
import {
	fakeAuthServerRequests,
	startFakeAuthServer,
	stopFakeAuthServer
} from './src/lib/testing/fake-auth-server.commands.js';
import { emulateMotion } from './src/lib/testing/motion.commands.js';
import {
	dragAndHold,
	dragBy,
	dragDown,
	moveHeldBy,
	pressDown,
	pressUp,
	swipe
} from './src/lib/testing/pointer.commands.js';

const appVersion = process.env.APP_VERSION || 'dev';
const appBuildDate = process.env.APP_BUILD_DATE || new Date().toISOString();
const e2eBuild = process.env.E2E_BUILD === '1';
const migrationTests = 'src/lib/server/db/migrations.test.ts';
const onlyMigrations = process.env.TEST_MIGRATIONS === '1';
const featureFiles = 'src/**/*.feature';
const componentFeatureFiles = 'src/**/*.component.feature';

export default defineConfig({
	define: {
		__APP_VERSION__: JSON.stringify(appVersion),
		__APP_BUILD_DATE__: JSON.stringify(appBuildDate),
		__E2E_BUILD__: JSON.stringify(e2eBuild)
	},
	plugins: [
		sveltekit({
			compilerOptions: {
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			paths: { relative: false },
			adapter: adapter({ out: process.env.BUILD_DIR || 'build' })
		})
	],
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				define: { __APP_VERSION__: JSON.stringify('test-version'), __E2E_BUILD__: 'false' },
				test: {
					name: 'server',
					environment: 'node',
					include: onlyMigrations
						? [migrationTests]
						: ['src/**/*.{test,spec}.{js,ts}', 'scripts/**/*.{test,spec}.{js,ts}'],
					exclude: onlyMigrations ? [] : [migrationTests],
					setupFiles: ['src/lib/testing/no-internet.ts']
				}
			},
			{
				extends: './vite.config.ts',
				define: { __APP_VERSION__: JSON.stringify('test-version'), __E2E_BUILD__: 'false' },
				plugins: [quickpickle()],
				test: {
					name: 'features',
					environment: 'node',
					include: onlyMigrations ? [] : [featureFiles],
					exclude: [componentFeatureFiles],
					setupFiles: ['src/lib/testing/no-internet.ts', 'src/lib/testing/steps.ts']
				}
			},
			{
				extends: './vite.config.ts',
				define: { __APP_VERSION__: JSON.stringify('test-version'), __E2E_BUILD__: 'false' },
				plugins: [quickpickle()],
				test: {
					name: 'component',
					include: onlyMigrations ? [] : [componentFeatureFiles],
					setupFiles: ['src/lib/testing/component-steps.ts'],
					browser: {
						enabled: true,
						headless: true,
						provider: playwright({ contextOptions: { reducedMotion: 'reduce' } }),
						instances: [{ browser: 'chromium' }],
						commands: {
							startFakeAuthServer,
							fakeAuthServerRequests,
							stopFakeAuthServer,
							dragAndHold,
							dragBy,
							dragDown,
							moveHeldBy,
							pressDown,
							pressUp,
							swipe,
							emulateMotion
						}
					}
				}
			}
		]
	}
});
