// Tests only. A fake of the Google endpoints the server calls during sign-in, so no test
// touches the real Google or the internet.
//
// How a test sign-in works:
// - The browser never reaches Google: e2e/fake-google/browser.ts sends the redirect to
//   Google's sign-in page straight back to the app's callback with a made-up code.
// - The code carries the email the test picked (see `fakeCode`), so one fake serves every
//   test and worker at once.
// - The server exchanges the code at Google's token endpoint. With GOOGLE_FAKE_URL set,
//   the app sends that request here instead (src/lib/server/auth/google.ts).
//
// Better Auth 1.7 reads the user from the ID token without checking its signature, so the
// fake does not need to be trusted. It still signs its tokens with a test key and serves
// that key at Google's JWKS path, in case a later version starts checking.
//
// Run it on its own (Playwright does): node e2e/fake-google/server.ts, with PORT set.
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { SignJWT, exportJWK, generateKeyPair } from 'jose';

/** The Google account a test signs in with. */
export interface FakeAccount {
	email: string;
	/** Google's stable account id. Defaults to one derived from the email. */
	sub?: string;
	name?: string;
}

/** The made-up authorization code for `account`. The fake token endpoint reads it back. */
export function fakeCode(account: FakeAccount): string {
	const sub = account.sub ?? `sub-${account.email.toLowerCase()}`;
	const name = account.name ?? 'Test Owner';
	return Buffer.from(JSON.stringify({ email: account.email, sub, name })).toString('base64url');
}

function readCode(code: string): Required<FakeAccount> | undefined {
	try {
		const account = JSON.parse(Buffer.from(code, 'base64url').toString()) as Required<FakeAccount>;
		return typeof account.email === 'string' ? account : undefined;
	} catch {
		return undefined;
	}
}

export interface FakeGoogle {
	/** Where the fake listens, for GOOGLE_FAKE_URL. */
	url: string;
	close: () => Promise<void>;
}

/** Starts the fake on `port` (0 picks a free one). */
export async function startFakeGoogle({ port = 0 } = {}): Promise<FakeGoogle> {
	const { privateKey, publicKey } = await generateKeyPair('RS256');
	const jwk = { ...(await exportJWK(publicKey)), kid: 'fake-google', alg: 'RS256', use: 'sig' };

	const server = createServer((req, res) => {
		const url = new URL(req.url ?? '/', 'http://fake-google');
		const json = (status: number, body: unknown) => {
			res.writeHead(status, { 'content-type': 'application/json' });
			res.end(JSON.stringify(body));
		};

		if (req.method === 'POST' && url.pathname === '/token') {
			let body = '';
			req.on('data', (chunk: Buffer) => (body += chunk.toString()));
			req.on('end', () => {
				const form = new URLSearchParams(body);
				const account = readCode(form.get('code') ?? '');
				if (!account) return json(400, { error: 'invalid_grant' });
				void new SignJWT({ email: account.email, email_verified: true, name: account.name })
					.setProtectedHeader({ alg: 'RS256', kid: 'fake-google' })
					.setIssuer('https://accounts.google.com')
					.setAudience(form.get('client_id') ?? 'test-client-id')
					.setSubject(account.sub)
					.setIssuedAt()
					.setExpirationTime('1h')
					.sign(privateKey)
					.then((idToken) =>
						json(200, {
							access_token: 'fake-access-token',
							token_type: 'Bearer',
							expires_in: 3600,
							scope: 'openid email profile',
							id_token: idToken
						})
					);
			});
			return;
		}
		if (url.pathname === '/oauth2/v3/certs') return json(200, { keys: [jwk] });
		json(404, { error: 'not_found' });
	});

	await new Promise<void>((resolve) => server.listen(port, '127.0.0.1', resolve));
	const { port: actual } = server.address() as AddressInfo;
	return {
		url: `http://127.0.0.1:${actual}`,
		close: () => new Promise<void>((resolve) => server.close(() => resolve()))
	};
}

/**
 * Signs in over plain HTTP, the way a browser would, but without one. `handle` sends a
 * request to the app: `fetch` for a running server, or `auth.handler` in Vitest.
 * Returns the callback's response (a redirect; on success it sets the auth session cookie).
 */
export async function signInOverHttp(
	handle: (request: Request) => Promise<Response>,
	origin: string,
	account: FakeAccount
): Promise<Response> {
	const start = await handle(
		new Request(`${origin}/api/auth/sign-in/social`, {
			method: 'POST',
			headers: { 'content-type': 'application/json', origin },
			body: JSON.stringify({ provider: 'google', callbackURL: '/settings' })
		})
	);
	if (!start.ok) throw new Error(`sign-in did not start: ${start.status}`);
	const { url } = (await start.json()) as { url: string };
	const cookie = start.headers
		.getSetCookie()
		.map((c) => c.split(';')[0])
		.join('; ');
	const callback = new URL(`${origin}/api/auth/callback/google`);
	callback.searchParams.set('code', fakeCode(account));
	callback.searchParams.set('state', new URL(url).searchParams.get('state') ?? '');
	return handle(new Request(callback, { headers: { cookie }, redirect: 'manual' }));
}

if (import.meta.main) {
	const fake = await startFakeGoogle({ port: Number(process.env.PORT ?? 0) });
	console.log(`fake Google listening on ${fake.url}`);
}
