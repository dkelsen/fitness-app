import { betterAuth } from 'better-auth';
import { expect, it } from 'vitest';
import { googleApiAt } from './google.js';

const client = { clientId: 'test-client-id', clientSecret: 'test-client-secret' };

function authWithFakeGoogle() {
	return betterAuth({
		baseURL: 'http://localhost',
		secret: 'test-secret-that-is-at-least-32-characters-long',
		socialProviders: { google: client, github: client },
		plugins: [googleApiAt('http://127.0.0.1:1', client)]
	});
}

async function providers() {
	const plain = await betterAuth({
		baseURL: 'http://localhost',
		secret: 'test-secret-that-is-at-least-32-characters-long',
		socialProviders: { google: client, github: client }
	}).$context;
	const faked = await authWithFakeGoogle().$context;
	const byId = (list: typeof plain.socialProviders, id: string) =>
		list.find((provider) => provider.id === id)!.validateAuthorizationCode.toString();
	return {
		google: {
			plain: byId(plain.socialProviders, 'google'),
			faked: byId(faked.socialProviders, 'google')
		},
		github: {
			plain: byId(plain.socialProviders, 'github'),
			faked: byId(faked.socialProviders, 'github')
		}
	};
}

it('sends only Google code exchanges to the fake Google', async () => {
	const { google, github } = await providers();

	expect(google.faked).not.toBe(google.plain);
	expect(github.faked).toBe(github.plain);
});

it('shows Better Auth that the fake Google plugin is on', async () => {
	const context = await authWithFakeGoogle().$context;

	expect(context.hasPlugin('google-api-at')).toBe(true);
});
