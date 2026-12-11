// Every URL that matches no page. Without this route SvelteKit loads an unknown URL as a
// new document (it could be a server route), which would break the back rules in
// #lib/navigation/navigation.ts. Here the app stays loaded and shows its error page.
// Server routes (/api/...) still answer requests that come from outside the app.
import { error } from '@sveltejs/kit';

export function load() {
	error(404, 'Not found');
}
