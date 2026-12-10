// Tests only: sends the server's requests to Google's APIs to a fake Google instead.
//
// Better Auth has no option for Google's token endpoint, but it calls `fetch` each time,
// so the app swaps `globalThis.fetch` when GOOGLE_FAKE_URL is set (see ./index.ts).
// Production never sets it and talks to the real Google. The browser's trip to Google's
// sign-in page is faked by the tests (e2e/fake-google/browser.ts).

const GOOGLE_API_ORIGINS = [
	'https://oauth2.googleapis.com',
	'https://www.googleapis.com',
	'https://openidconnect.googleapis.com'
];

/**
 * Sends every request to a Google API origin to `fakeUrl`, keeping the path
 * (https://oauth2.googleapis.com/token goes to <fakeUrl>/token). Returns a function that
 * puts the real `fetch` back.
 */
export function redirectGoogleApis(fakeUrl: string): () => void {
	const realFetch = globalThis.fetch;
	const base = fakeUrl.replace(/\/$/, '');
	globalThis.fetch = (input, init) => {
		const url = input instanceof Request ? input.url : String(input);
		const origin = GOOGLE_API_ORIGINS.find((o) => url.startsWith(`${o}/`));
		if (!origin) return realFetch(input, init);
		const target = base + url.slice(origin.length);
		return input instanceof Request
			? realFetch(new Request(target, input), init)
			: realFetch(target, init);
	};
	return () => {
		globalThis.fetch = realFetch;
	};
}
