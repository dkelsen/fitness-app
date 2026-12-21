import type { BrowserCommand } from 'vitest/node';

const API = '**/api/**';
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
		// This fake has no sync server. A 401 would sign a signed-in Owner out (#122).
		return route.fulfill({ status: email ? 503 : 401 });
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
