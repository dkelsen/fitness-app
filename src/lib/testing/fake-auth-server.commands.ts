import type { BrowserCommand } from 'vitest/node';

const API = '**/api/**';
const NO_SYNC_SERVER = 503;
const NOT_SIGNED_IN = 401;
const requests = new Map<string, string[]>();

const sessionOf = (email: string | null) =>
	email
		? {
				user: { id: 'owner', email, name: 'Owner' },
				session: { id: 'auth-session', userId: 'owner' }
			}
		: null;

export const startFakeAuthServer: BrowserCommand<[email: string | null]> = async (
	context,
	email
) => {
	const paths: string[] = [];
	requests.set(context.sessionId, paths);
	await context.page.unroute(API);
	await context.page.route(API, (route) => {
		const path = new URL(route.request().url()).pathname;
		paths.push(path);
		if (path === '/api/auth/get-session') return route.fulfill({ json: sessionOf(email) });
		if (path === '/api/auth/sign-out') return route.fulfill({ json: { success: true } });
		return route.fulfill({ status: email ? NO_SYNC_SERVER : NOT_SIGNED_IN });
	});
};

export const fakeAuthServerRequests: BrowserCommand<[]> = (context) =>
	requests.get(context.sessionId) ?? [];

export const stopFakeAuthServer: BrowserCommand<[]> = async (context) => {
	requests.delete(context.sessionId);
	await context.page.unroute(API);
};

declare module 'vitest/browser' {
	interface BrowserCommands {
		startFakeAuthServer: (email: string | null) => Promise<void>;
		fakeAuthServerRequests: () => Promise<string[]>;
		stopFakeAuthServer: () => Promise<void>;
	}
}
