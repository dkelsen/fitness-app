// A page one level inside Programs, for the navigation tests (e2e/navigation.e2e.ts) until
// real deeper pages exist. It is a 404 in every build but the end-to-end one (E2E_BUILD=1,
// see vite.config.ts), so the production image never shows it.
import { error } from '@sveltejs/kit';

export function load() {
	if (!__E2E_BUILD__) error(404, 'Not found');
}
