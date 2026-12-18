const GOOGLE_API_ORIGINS = [
	'https://oauth2.googleapis.com',
	'https://www.googleapis.com',
	'https://openidconnect.googleapis.com'
];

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
