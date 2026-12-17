// The component gallery: live examples of the app's behaviour components, to try on a
// phone. A 404 in a production build (see #lib/dev/dev-tools.ts).
import { error } from '@sveltejs/kit';
import { devToolsOn } from '#lib/dev/dev-tools.js';

export function load() {
	if (!devToolsOn) error(404, 'Not found');
}
