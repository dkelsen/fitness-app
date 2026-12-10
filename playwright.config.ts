import { defineConfig } from '@playwright/test';

// Set E2E_PORT to run several checkouts side by side.
const port = Number(process.env.E2E_PORT ?? 4173);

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
	use: { baseURL: `http://localhost:${port}` },
	projects: [
		{ name: 'chromium', use: { browserName: 'chromium', ...phone } },
		{ name: 'firefox', use: { browserName: 'firefox', ...phone } }
	],
	// Tests run against the built app on the Node server, as in production. The server
	// starts as in the container (scripts/start.js: migrations, then the server), against
	// an empty in-memory PGlite database served over the Postgres protocol.
	webServer: {
		command:
			'pnpm build && pglite-server --db=memory:// --port=0 --max-connections=10 --include-database-url --run "node scripts/start.js"',
		port,
		// E2E_ROUTES turns on pages that exist only for tests (src/routes/programs/test-deep).
		// APP_VERSION and APP_BUILD_DATE fix what Settings > About shows (see vite.config.ts).
		env: {
			PORT: String(port),
			E2E_ROUTES: '1',
			APP_VERSION: 'e2e1234',
			APP_BUILD_DATE: '2026-12-09T23:30:00Z'
		},
		reuseExistingServer: false
	}
});
