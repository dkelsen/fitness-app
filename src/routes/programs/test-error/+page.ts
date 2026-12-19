import { error } from '@sveltejs/kit';

export function load() {
	error(__E2E_BUILD__ ? 500 : 404, 'Test error');
}
