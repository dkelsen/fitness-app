import { defineConfig } from '@playwright/test';
import { OWNER_EMAIL } from './e2e/fake-google/browser.js';

const port = Number(process.env.E2E_PORT ?? 4173);
const origin = `http://localhost:${port}`;
const fakeGooglePort = port + 10000;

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
				PGMAX: '1'
			},
			reuseExistingServer: false
		}
	]
});
