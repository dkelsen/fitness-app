// A page that fails to load, for the error page test (e2e/error-page.e2e.ts). It is a 404
// in every build but the end-to-end one (E2E_BUILD=1, see vite.config.ts), so the
// production image never shows it.
import { error } from '@sveltejs/kit';

export function load() {
	error(__E2E_BUILD__ ? 500 : 404, 'Test error');
}
