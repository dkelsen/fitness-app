import { defineConfig } from '@playwright/test';
import { OWNER_EMAIL } from './e2e/fake-google/browser.js';

// Set E2E_PORT to run several checkouts side by side.
const port = Number(process.env.E2E_PORT ?? 4173);
const origin = `http://localhost:${port}`;
// The fake Google gets its own port per checkout too.
const fakeGooglePort = port + 10000;

// An Android phone-sized screen (Pixel 7). Both browsers use it. Playwright's Firefox
// has no mobile emulation (`isMobile`), so neither project uses it.
const phone = {
	viewport: { width: 412, height: 915 },
	deviceScaleFactor: 2.625,
	hasTouch: true
};

export default defineConfig({
	testDir: 'e2e',
	testMatch: '**/*.e2e.ts',
	globalSetup: './e2e/global-setup.ts',
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 1 : 0,
	reporter: process.env.CI ? [['github'], ['list']] : 'list',
	use: { baseURL: origin },
	projects: [
		{ name: 'chromium', use: { browserName: 'chromium', ...phone } },
		{ name: 'firefox', use: { browserName: 'firefox', ...phone } }
	],
	// Tests run against the built app on the Node server, as in production. The server
	// starts as in the container (scripts/start.js: migrations, then the server), against
	// an empty in-memory PGlite database served over the Postgres protocol.
	//
	// Sign-in runs end to end against a fake Google (e2e/fake-google). The server sends
	// its Google requests to the fake (GOOGLE_FAKE_URL); the browser side is in
	// e2e/fake-google/browser.ts.
	webServer: [
		{
			command: 'node e2e/fake-google/server.ts',
			port: fakeGooglePort,
			env: { PORT: String(fakeGooglePort) },
			reuseExistingServer: false
		},
		{
			command:
				'pnpm build && pglite-server --db=memory:// --port=0 --max-connections=10 --include-database-url --run "node scripts/start.js"',
			port,
			// E2E_BUILD makes the one build with the test switches: the fake Google
			// (GOOGLE_FAKE_URL) and the test-only pages (src/routes/programs/test-deep). No other
			// build has them (see vite.config.ts). APP_VERSION and APP_BUILD_DATE fix what Settings > About shows (see vite.config.ts).
			env: {
				PORT: String(port),
				ORIGIN: origin,
				E2E_BUILD: '1',
				APP_VERSION: 'e2e1234',
				APP_BUILD_DATE: '2026-12-09T23:30:00Z',
				GOOGLE_FAKE_URL: `http://127.0.0.1:${fakeGooglePort}`,
				GOOGLE_CLIENT_ID: 'test-client-id',
				GOOGLE_CLIENT_SECRET: 'test-client-secret',
				BETTER_AUTH_SECRET: 'e2e-secret-that-is-at-least-32-characters-long',
				ALLOWED_EMAIL: OWNER_EMAIL,
				// Turns on the Sync check page (e2e/sync-check.e2e.ts). It is read when the
				// server runs, so the same build serves it off too.
				SYNC_CHECK: '1',
				// One database connection: PGlite's socket server mixes up queries that
				// arrive on several connections at once (seen with parallel sign-ins).
				PGMAX: '1'
			},
			reuseExistingServer: false
		}
	]
});
