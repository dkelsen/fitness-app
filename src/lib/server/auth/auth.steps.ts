import { AfterAll, Given, Then, When } from 'quickpickle';
import { expect, vi } from 'vitest';
import {
	signInOverHttp,
	startFakeGoogle,
	type FakeGoogle
} from '../../../../e2e/fake-google/server.js';
import type { TestDb } from '../db/pglite.js';
import { freshTestDb } from '../../testing/fresh-db.js';
import { createAuth, type Auth } from './auth.js';
import { NOT_FOUND_ROUTE, routesServing } from '../../testing/routes.js';
import type { DeviceWorld as World } from '../../testing/device-world.js';

const ORIGIN = 'http://localhost';
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

interface AuthServer {
	google: FakeGoogle;
	testDb: TestDb;
}

let running: Promise<AuthServer> | undefined;

async function startAuthServer(): Promise<AuthServer> {
	const google = await startFakeGoogle();
	return { google, testDb: await freshTestDb() };
}

export function authServer(): Promise<AuthServer> {
	running ??= startAuthServer();
	return running;
}

AfterAll(async () => {
	const closing = running;
	running = undefined;
	const stopped = await closing;
	await stopped?.google.close();
	await stopped?.testDb.close();
});

async function authFor(allowedEmail: string): Promise<Auth> {
	const { google, testDb } = await authServer();
	return createAuth({
		db: testDb.db,
		baseURL: ORIGIN,
		secret: 'a-test-secret-that-is-long-enough-for-better-auth',
		googleClientId: 'test-client-id',
		googleClientSecret: 'test-client-secret',
		allowedEmail,
		rateLimit: false,
		googleApiUrl: google.url
	});
}

const auth = (world: World) => world.auth as Auth;
const signedIn = (world: World) => world.signedIn as Response;

const hasAuthSession = (response: Response) =>
	response.headers
		.getSetCookie()
		.some((c) => c.includes('session_token=') && !c.includes('Max-Age=0'));

const locationOf = (response: Response) => new URL(response.headers.get('location') ?? '', ORIGIN);

const cookieHeader = (response: Response) =>
	response.headers
		.getSetCookie()
		.map((c) => c.split(';')[0])
		.join('; ');

const signIn = (world: World, email: string) =>
	signInOverHttp((request) => auth(world).handler(request), ORIGIN, { email });

async function authSessionEnd(world: World): Promise<number | null> {
	const response = await auth(world).handler(
		new Request(`${ORIGIN}/api/auth/get-session`, {
			headers: { cookie: cookieHeader(signedIn(world)) }
		})
	);
	const body = (await response.json()) as { session: { expiresAt: string } } | null;
	return body ? new Date(body.session.expiresAt).getTime() : null;
}

Given('the allowed email is {string}', async (world: World, email: string) => {
	world.auth = await authFor(email.replaceAll('\\n', '\n'));
});

When('{string} signs in with Google', async (world: World, email: string) => {
	const signedInAt = Date.now();
	vi.useFakeTimers({ toFake: ['Date'] });
	vi.setSystemTime(signedInAt);
	world.signedInAt = signedInAt;
	world.signedIn = await signIn(world, email);
});

Given(
	'{string} signed in with Google and got an Auth Session while it was the allowed email',
	async (world: World, email: string) => {
		world.auth = await authFor(email);
		expect(hasAuthSession(await signIn(world, email))).toBe(true);
	}
);

Then(
	'the sign-in goes back with status {int} to {string} with the error {string}',
	(world: World, status: number, path: string, error: string) => {
		expect(signedIn(world).status).toBe(status);
		expect(locationOf(signedIn(world)).pathname).toBe(path);
		expect(locationOf(signedIn(world)).searchParams.get('error')).toBe(error);
	}
);

Then('the error says {string}', (world: World, description: string) => {
	expect(locationOf(signedIn(world)).searchParams.get('error_description')).toBe(description);
});

Then('the sign-in has the error {string}', (world: World, error: string) => {
	expect(locationOf(signedIn(world)).searchParams.get('error')).toBe(error);
});

Then('the sign-in has no error', (world: World) => {
	expect(locationOf(signedIn(world)).searchParams.get('error')).toBeNull();
});

Then('the sign-in gives no Auth Session', (world: World) => {
	expect(hasAuthSession(signedIn(world))).toBe(false);
});

Then('the sign-in gives an Auth Session', (world: World) => {
	expect(hasAuthSession(signedIn(world))).toBe(true);
});

Then('there is no account for {string}', async (world: World, email: string) => {
	const { testDb } = await authServer();
	const { rows } = await testDb.client.query(
		'select id from "user" where lower(email) = lower($1)',
		[email]
	);
	expect(rows).toHaveLength(0);
});

When(
	/^a Device calls (GET|POST) \/api\/auth(\S+) for "([^"]*)"$/,
	async (world: World, method: string, path: string, email: string) => {
		world.response = await auth(world).handler(
			new Request(`${ORIGIN}/api/auth${path}`, {
				method,
				headers: { 'content-type': 'application/json', origin: ORIGIN },
				body: method === 'POST' ? JSON.stringify({ email }) : undefined
			})
		);
	}
);

Then('the Auth Session cookie has the Max-Age {int}', (world: World, maxAge: number) => {
	const cookie = signedIn(world)
		.headers.getSetCookie()
		.find((c) => c.includes('session_token='));
	expect(cookie).toMatch(new RegExp(`Max-Age=${maxAge}(;|$)`));
});

Then('the Auth Session ends {int} days after sign-in', async (world: World, days: number) => {
	expect(await authSessionEnd(world)).toBe((world.signedInAt as number) + days * DAY);
});

When(
	'the Owner uses the Auth Session {int} hours after sign-in, and then {int} hours after sign-in',
	async (world: World, first: number, second: number) => {
		const signedInAt = world.signedInAt as number;
		world.hours = [first, second];
		vi.setSystemTime(signedInAt + first * HOUR);
		world.firstEnd = await authSessionEnd(world);
		world.usedAt = signedInAt + second * HOUR;
		vi.setSystemTime(world.usedAt as number);
		world.secondEnd = await authSessionEnd(world);
	}
);

Then(
	'after {int} hours the Auth Session ends {int} days after sign-in',
	(world: World, hours: number, days: number) => {
		expect((world.hours as number[])[0]).toBe(hours);
		expect(world.firstEnd).toBe((world.signedInAt as number) + days * DAY);
	}
);

Then(
	'after {int} hours the Auth Session ends {int} days after that use',
	(world: World, hours: number, days: number) => {
		expect((world.hours as number[])[1]).toBe(hours);
		expect(world.secondEnd).toBe((world.usedAt as number) + days * DAY);
	}
);

When(
	'the Owner uses the Auth Session {int} days after sign-in',
	async (world: World, days: number) => {
		vi.setSystemTime((world.signedInAt as number) + days * DAY);
		world.end = await authSessionEnd(world);
	}
);

Then('the Auth Session still holds', (world: World) => {
	expect(world.end).not.toBeNull();
});

Then(/^the app has no page at (\/\S*)$/, (_world: World, path: string) => {
	expect(routesServing(path)).toEqual([NOT_FOUND_ROUTE]);
});
