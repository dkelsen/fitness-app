import type { Handle } from '@sveltejs/kit/hooks';
import { getAuth } from '#lib/server/auth/index.js';

export const handle: Handle = ({ event, resolve }) => {
	if (event.url.pathname.startsWith('/api/auth/')) return getAuth().handler(event.request);
	return resolve(event);
};
