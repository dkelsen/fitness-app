import type { BrowserCommand } from 'vitest/node';
import type { Frame, Page, Request, Response } from '@playwright/test';

const API = '**/api/**';
const NO_SYNC_SERVER = 503;
const NOT_SIGNED_IN = 401;
const RECENT = 40;
const IS_FAKE = '/api/is-this-the-fake-server';
const TAKES_OVER_MS = 2000;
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
	return path.startsWith('/api/') && path !== IS_FAKE ? path : null;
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

async function untilRequestsReachTheFake(frame: Frame) {
	const reached = await frame.evaluate(
		async ({ url, ms }) => {
			const end = performance.now() + ms;
			while (performance.now() < end) {
				const { status } = await fetch(url, { cache: 'no-store' });
				if (status === 204) return true;
			}
			return false;
		},
		{ url: IS_FAKE, ms: TAKES_OVER_MS }
	);
	if (!reached) {
		throw new Error(`Requests still reach the real server ${TAKES_OVER_MS} ms after page.route`);
	}
}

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
		if (path === IS_FAKE) return route.fulfill({ status: 204 });
		paths.push(path);
		if (path === '/api/auth/get-session') return route.fulfill({ json: sessionOf(email) });
		if (path === '/api/auth/sign-out') return route.fulfill({ json: { success: true } });
		return route.fulfill({ status: email ? NO_SYNC_SERVER : NOT_SIGNED_IN });
	});
	await untilRequestsReachTheFake(await context.frame());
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
