import { error } from '@sveltejs/kit';

export function load() {
	if (!__E2E_BUILD__) error(404, 'Not found');
}
