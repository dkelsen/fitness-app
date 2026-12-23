import type { BrowserCommand } from 'vitest/node';
import type { Page, Request, Response } from '@playwright/test';

const API = '**/api/**';
const NO_SYNC_SERVER = 503;
const NOT_SIGNED_IN = 401;
const RECENT = 40;
const requests = new Map<string, string[]>();
const seen = new Map<string, string[]>();
const watchers = new Map<string, { page: Page; stop: () => void }>();

const sessionOf = (email: string | null) =>
	email
		? {
				user: { id: 'owner', email, name: 'Owner' },
				session: { id: 'auth-session', userId: 'owner' }
			}
		: null;

const apiPath = (request: Request) => {
	const path = new URL(request.url()).pathname;
	return path.startsWith('/api/') ? path : null;
};

function watchApiRequests(sessionId: string, page: Page) {
	if (watchers.get(sessionId)?.page === page) return;
	watchers.get(sessionId)?.stop();
	const log: string[] = [];
	seen.set(sessionId, log);
	const at = () => new Date().toISOString().slice(11, 23);
	const onResponse = (response: Response) => {
		const path = apiPath(response.request());
		if (path) log.push(`${at()} ${response.request().method()} ${path} ${response.status()}`);
	};
	const onFailed = (request: Request) => {
		const path = apiPath(request);
		if (path)
			log.push(`${at()} ${request.method()} ${path} failed: ${request.failure()?.errorText}`);
	};
	page.on('response', onResponse);
	page.on('requestfailed', onFailed);
	watchers.set(sessionId, {
		page,
		stop: () => {
			page.off('response', onResponse);
			page.off('requestfailed', onFailed);
		}
	});
}

const note = (sessionId: string, text: string) =>
	seen.get(sessionId)?.push(`${new Date().toISOString().slice(11, 23)} ${text}`);

export const startFakeAuthServer: BrowserCommand<[email: string | null]> = async (
	context,
	email
) => {
	watchApiRequests(context.sessionId, context.page);
	seen.get(context.sessionId)?.splice(0);
	note(context.sessionId, `start fake server for ${email}`);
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
	note(context.sessionId, 'fake server routes');
};

export const fakeAuthServerRequests: BrowserCommand<[], string[]> = (context) =>
	requests.get(context.sessionId) ?? [];

export const apiRequestsSeen: BrowserCommand<[], string> = (context) =>
	(seen.get(context.sessionId) ?? []).slice(-RECENT).join('\n');

export const stopFakeAuthServer: BrowserCommand<[]> = async (context) => {
	requests.delete(context.sessionId);
	await context.page.unroute(API);
	note(context.sessionId, 'stop fake server');
};
