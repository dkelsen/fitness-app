import { execSync } from 'node:child_process';
import { rmSync } from 'node:fs';

/** Two builds with different versions, for the test that a new build replaces an old one. */
export const VERSION_BUILDS = { previous: 'build-e2e/previous', next: 'build-e2e/next' } as const;

// Runs after the webServer has built and started the main app, so the builds don't overlap.
export default function globalSetup() {
	rmSync('build-e2e', { recursive: true, force: true });
	for (const [name, dir] of Object.entries(VERSION_BUILDS)) {
		execSync('pnpm exec vite build', {
			stdio: 'ignore',
			env: { ...process.env, APP_VERSION: `e2e-${name}`, BUILD_DIR: dir }
		});
	}
}
