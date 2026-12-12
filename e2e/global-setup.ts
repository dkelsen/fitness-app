import { execSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import type { FullConfig } from '@playwright/test';
import { OWNER_EMAIL } from './fake-google/browser.js';
import { signInOverHttp } from './fake-google/server.js';

/**
 * Two production builds (no E2E_BUILD) with different versions, for the test that a new
 * build replaces an old one and the test that production has no test switches.
 */
export const VERSION_BUILDS = { previous: 'build-e2e/previous', next: 'build-e2e/next' } as const;

// Runs after the webServer has built and started the main app, so the builds don't overlap.
export default async function globalSetup(config: FullConfig) {
	// Sign the owner in once, so their user row exists before tests run in parallel. Two
	// first sign-ins at the same moment would both try to create it, and one would fail.
	const origin = config.projects[0].use.baseURL ?? '';
	const response = await signInOverHttp(fetch, origin, { email: OWNER_EMAIL });
	if (response.status !== 302 || !response.headers.getSetCookie().length) {
		throw new Error(`the owner's first sign-in failed: ${response.status}`);
	}

	rmSync('build-e2e', { recursive: true, force: true });
	for (const [name, dir] of Object.entries(VERSION_BUILDS)) {
		execSync('pnpm exec vite build', {
			stdio: 'ignore',
			env: { ...process.env, E2E_BUILD: '', APP_VERSION: `e2e-${name}`, BUILD_DIR: dir }
		});
	}
}
