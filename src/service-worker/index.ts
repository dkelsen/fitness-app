/// <reference no-default-lib="true"/>
/// <reference lib="esnext" />
/// <reference lib="webworker" />

/*
 * Makes FitAlly open fully offline after the first visit, and updates it quietly.
 *
 * - Install: cache the app build (JS, CSS and the bundled fonts), the static files and the
 *   app shell, in one cache per version.
 * - No skipWaiting(): a new version installs in the background and waits. It takes over on
 *   the next launch, when no window uses the old version any more. There is no prompt.
 * - SSR is off, so every page is the same shell. Every navigation gets the cached shell,
 *   which also makes pages that were never visited open offline.
 * - The API (sign-in, health) and anything not cached always go to the network.
 */
import { self } from '$app/service-worker';
import { version } from '$app/env';
import { immutable, assets } from '$app/manifest';
import { asset, resolve } from '$app/paths';

const CACHE = `fitally-${version}`;
const SHELL = resolve('/');
const PRECACHE = [
	SHELL,
	...immutable.map((file) => resolve(file.path)),
	...assets.map((file) => asset(file.path))
];
const PRECACHED = new Set(PRECACHE);

self.addEventListener('install', (event) => {
	// 'reload' skips the HTTP cache, so files without a hash in their name (the shell, the
	// manifest, the icons) come fresh from the new version.
	const requests = PRECACHE.map((path) => new Request(path, { cache: 'reload' }));
	event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(requests)));
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			for (const key of await caches.keys()) {
				if (key !== CACHE) await caches.delete(key);
			}
			// Control the page of the first visit at once. On an update nothing changes on
			// screen: a waiting version only activates when no window is left open.
			await self.clients.claim();
		})()
	);
});

async function fromCache(key: string, request: Request) {
	const cache = await caches.open(CACHE);
	return (await cache.match(key)) ?? fetch(request);
}

self.addEventListener('fetch', (event) => {
	const { request } = event;
	if (request.method !== 'GET') return;

	const url = new URL(request.url);
	if (url.origin !== self.location.origin) return;

	if (request.mode === 'navigate' && !url.pathname.startsWith(`${SHELL}api/`)) {
		event.respondWith(fromCache(SHELL, request));
	} else if (PRECACHED.has(url.pathname)) {
		event.respondWith(fromCache(url.pathname, request));
	}
});
