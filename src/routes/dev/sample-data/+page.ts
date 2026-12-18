// The dev-only sample data page. A 404 in a production build (see #lib/dev/dev-tools.ts).
import { error } from '@sveltejs/kit';
import { devToolsOn } from '#lib/dev/dev-tools.js';

export function load() {
	if (!devToolsOn) error(404, 'Not found');
}
