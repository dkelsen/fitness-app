import { After, Given, Then, When } from 'quickpickle';
import { expect, vi } from 'vitest';

type AuthSessionModule = typeof import('./auth-session.svelte.js');

interface World {
	storage: Storage;
	answer: () => Promise<Response>;
	device: AuthSessionModule;
}

function memoryStorage(): Storage {
	const items = new Map<string, string>();
	return {
		get length() {
			return items.size;
		},
		clear: () => items.clear(),
		getItem: (key) => items.get(key) ?? null,
		key: (index) => [...items.keys()][index] ?? null,
		removeItem: (key) => void items.delete(key),
		setItem: (key, value) => void items.set(key, value)
	};
}

const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const sessionOf = (email: string) => ({
	user: { id: 'owner', email, name: 'Owner' },
	session: { id: 'auth-session', userId: 'owner' }
});

async function server(world: World, answer: () => Promise<Response>) {
	world.answer = answer;
	await world.device.refreshAuthSession();
}

async function startDevice(world: World) {
	vi.stubEnv('BETTER_AUTH_URL', 'http://fitally.test');
	vi.stubGlobal('localStorage', world.storage);
	vi.stubGlobal('fetch', () => world.answer());
	vi.resetModules();
	world.device = await import('./auth-session.svelte.js');
}

After((world: World) => {
	if (world.device) {
		vi.unstubAllGlobals();
		vi.unstubAllEnvs();
	}
	return Promise.resolve();
});

Given('the Owner signed in on this Device as {string}', async (world: World, email: string) => {
	world.storage = memoryStorage();
	await startDevice(world);
	await server(world, () => Promise.resolve(json(sessionOf(email))));
	expect(world.device.authSession.email).toBe(email);
});

Given('the Owner never signed in on this Device', async (world: World) => {
	world.storage = memoryStorage();
	await startDevice(world);
	expect(world.device.authSession.signedIn).toBe(false);
});

When('the server says the Owner is signed out', (world: World) =>
	server(world, () => Promise.resolve(json(null)))
);

When('the server says the Owner is signed in as {string}', (world: World, email: string) =>
	server(world, () => Promise.resolve(json(sessionOf(email))))
);

When("this Device can't reach the server", (world: World) =>
	server(world, () => Promise.reject(new TypeError('Failed to fetch')))
);

When('the server answers with error {int}', (world: World, status: number) =>
	server(world, () => Promise.resolve(json({ message: 'Server error' }, status)))
);

function expectSignedIn(world: World, email: string) {
	expect(world.device.authSession).toMatchObject({ email, signedIn: true });
}

function expectSignedOut(world: World) {
	expect(world.device.authSession).toMatchObject({ email: null, signedIn: false });
}

Then('this Device is signed in as {string}', expectSignedIn);

Then('this Device is signed out', expectSignedOut);

Then(
	'after a restart this Device is still signed in as {string}',
	async (world: World, email: string) => {
		await startDevice(world);
		expectSignedIn(world, email);
	}
);

Then('after a restart this Device is still signed out', async (world: World) => {
	await startDevice(world);
	expectSignedOut(world);
});
