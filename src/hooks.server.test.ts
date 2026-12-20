import type { RequestEvent } from '@sveltejs/kit';
import { expect, it, vi } from 'vitest';

const authHandler = vi.hoisted(() => vi.fn(() => Promise.resolve(new Response('auth'))));
vi.mock('#lib/server/auth/index.js', () => ({ getAuth: () => ({ handler: authHandler }) }));

async function handled(path: string) {
	const { handle } = await import('./hooks.server.js');
	authHandler.mockClear();
	const resolve = vi.fn(() => Promise.resolve(new Response('app')));
	const request = new Request(`http://localhost${path}`);
	await handle({
		event: { url: new URL(request.url), request } as RequestEvent,
		resolve
	});
	return { byAuth: authHandler.mock.calls.length > 0, byApp: resolve.mock.calls.length > 0 };
}

it.each(['/api/auth/sign-in/social', '/api/auth/get-session'])(
	'%s goes to sign-in',
	async (path) => {
		expect(await handled(path)).toEqual({ byAuth: true, byApp: false });
	}
);

it.each([
	'/login',
	'/sign-up',
	'/sync-check',
	'/api/sync-check',
	'/api/sync',
	'/api/auth',
	'/api/authorize',
	'/settings/api/auth/x'
])('%s goes to the app routes', async (path) => {
	expect(await handled(path)).toEqual({ byAuth: false, byApp: true });
});
