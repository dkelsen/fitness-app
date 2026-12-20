import type { BetterAuthPlugin } from 'better-auth';
import { validateAuthorizationCode } from 'better-auth/oauth2';

export interface GoogleClient {
	clientId: string;
	clientSecret: string;
}

export function googleApiAt(apiUrl: string, client: GoogleClient): BetterAuthPlugin {
	const tokenEndpoint = `${apiUrl}/token`;
	return {
		id: 'google-api-at',
		init: (ctx) => ({
			context: {
				socialProviders: ctx.socialProviders.map((provider) =>
					provider.id === 'google'
						? {
								...provider,
								validateAuthorizationCode: ({ code, codeVerifier, redirectURI }) =>
									validateAuthorizationCode({
										code,
										codeVerifier,
										redirectURI,
										options: client,
										tokenEndpoint
									})
							}
						: provider
				)
			}
		})
	};
}
