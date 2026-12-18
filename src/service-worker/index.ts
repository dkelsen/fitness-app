/// <reference no-default-lib="true"/>
/// <reference lib="esnext" />
/// <reference lib="webworker" />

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
	const requests = PRECACHE.map((path) => new Request(path, { cache: 'reload' }));
	event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(requests)));
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			for (const key of await caches.keys()) {
				if (key !== CACHE) await caches.delete(key);
			}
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
