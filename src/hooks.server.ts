import type { Handle } from '@sveltejs/kit/hooks';
import { getAuth } from '#lib/server/auth/index.js';

// Better Auth answers everything under /api/auth (sign-in, the Google callback, the
// auth session, sign-out). Every other request goes to SvelteKit.
export const handle: Handle = ({ event, resolve }) => {
	if (event.url.pathname.startsWith('/api/auth/')) return getAuth().handler(event.request);
	return resolve(event);
};
