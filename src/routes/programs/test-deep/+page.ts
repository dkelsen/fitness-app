// A page one level inside Programs, for the navigation tests (e2e/navigation.e2e.ts) until
// real deeper pages exist. It is a 404 unless the server runs with E2E_ROUTES=1.
import { error } from '@sveltejs/kit';
import { E2E_ROUTES } from '$app/env/public';

export function load() {
	if (!E2E_ROUTES) error(404, 'Not found');
}
