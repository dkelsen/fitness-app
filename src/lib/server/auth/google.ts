import type { BetterAuthPlugin } from 'better-auth';
import { refreshAccessToken, validateAuthorizationCode } from 'better-auth/oauth2';

export interface GoogleClient {
	clientId: string;
	clientSecret: string;
}

export function googleApiAt(apiUrl: string, client: GoogleClient): BetterAuthPlugin {
	const tokenEndpoint = `${apiUrl.replace(/\/$/, '')}/token`;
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
									}),
								refreshAccessToken: (refreshToken) =>
									refreshAccessToken({ refreshToken, options: client, tokenEndpoint })
							}
						: provider
				)
			}
		})
	};
}
