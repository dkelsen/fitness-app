import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { betterAuth } from 'better-auth';
import { genericOAuth } from 'better-auth/plugins/generic-oauth';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { fakeCode, startFakeGoogle, type FakeGoogle } from '../../../../e2e/fake-google/server.js';
import { googleApiAt } from './google.js';

const client = { clientId: 'test-client-id', clientSecret: 'test-client-secret' };

let google: FakeGoogle;
let other: { url: string; close: () => Promise<void> };

async function startOtherProvider() {
	const server = createServer((req, res) => {
		res.writeHead(200, { 'content-type': 'application/json' });
		res.end(JSON.stringify({ access_token: 'other-access-token', token_type: 'Bearer' }));
	});
	await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
	const { port } = server.address() as AddressInfo;
	return {
		url: `http://127.0.0.1:${port}`,
		close: () => new Promise<void>((resolve) => server.close(() => resolve()))
	};
}

beforeAll(async () => {
	google = await startFakeGoogle();
	other = await startOtherProvider();
});

afterAll(async () => {
	await google?.close();
	await other?.close();
});

async function exchangeCode(providerId: string, code: string) {
	const context = await betterAuth({
		baseURL: 'http://localhost',
		secret: 'test-secret-that-is-at-least-32-characters-long',
		socialProviders: { google: client },
		plugins: [
			genericOAuth({
				config: [
					{
						providerId: 'other',
						...client,
						authorizationUrl: `${other.url}/authorize`,
						tokenUrl: `${other.url}/token`
					}
				]
			}),
			googleApiAt(google.url, client)
		]
	}).$context;
	const provider = context.socialProviders.find((p) => p.id === providerId)!;
	return provider.validateAuthorizationCode({
		code,
		codeVerifier: 'test-code-verifier',
		redirectURI: `http://localhost/api/auth/callback/${providerId}`
	});
}

it('exchanges a Google code at the fake Google', async () => {
	const tokens = await exchangeCode('google', fakeCode({ email: 'owner@example.com' }));

	expect(tokens?.accessToken).toBe('fake-access-token');
});

it("leaves another provider's code exchange at that provider", async () => {
	const tokens = await exchangeCode('other', 'other-code');

	expect(tokens?.accessToken).toBe('other-access-token');
});
