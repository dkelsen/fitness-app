import type * as Navigation from '$app/navigation';
import type * as State from '$app/state';
import { SvelteURL } from 'svelte/reactivity';

interface Entry {
	url: string;
	state: App.PageState;
}

interface FakePage {
	url: URL;
	params: Record<string, string>;
	state: App.PageState;
	status: number;
}

const START = new URL(location.href).href;

export const page: FakePage = $state({
	url: new SvelteURL(START),
	params: {},
	state: {},
	status: 200
});

export const navigations: string[] = [];

let entries: Entry[] = [{ url: START, state: {} }];
let at = 0;

function show(entry: Entry) {
	if (page.url.href !== entry.url) page.url = new SvelteURL(entry.url);
	page.state = entry.state;
}

const hrefOf = (url: string | URL) => new URL(url, page.url).href;

function push(entry: Entry) {
	entries = [...entries.slice(0, at + 1), entry];
	at = entries.length - 1;
	show(entry);
}

function replace(entry: Entry) {
	entries[at] = entry;
	show(entry);
}

function traverse(delta: number) {
	const target = Math.min(Math.max(at + delta, 0), entries.length - 1);
	setTimeout(() => {
		at = target;
		show(entries[at]);
		dispatchEvent(new PopStateEvent('popstate', { state: null }));
	});
}

for (const [name, run] of [
	['go', (delta = 0) => traverse(delta)],
	['back', () => traverse(-1)],
	['forward', () => traverse(1)]
] as const) {
	Object.defineProperty(history, name, { value: run, configurable: true });
}

addEventListener('click', (event) => {
	const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
	if (!link || event.defaultPrevented || event.button !== 0) return;
	if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
	const href = hrefOf(link.getAttribute('href') ?? '');
	if (new URL(href).origin !== location.origin) return;
	event.preventDefault();
	void goto(href);
});

export const goto: typeof Navigation.goto = (url, options = {}) => {
	const entry = { url: hrefOf(url), state: options.state ?? {} };
	if (!options.shallow) {
		const { pathname, search, hash } = new SvelteURL(entry.url);
		navigations.push(pathname + search + hash);
	}
	if (options.replace || options.replaceState) replace(entry);
	else push(entry);
	return Promise.resolve();
};

export const pushState: typeof Navigation.pushState = (url, state) => {
	push({ url: url === '' ? page.url.href : hrefOf(url), state });
	return Promise.resolve();
};

export const replaceState: typeof Navigation.replaceState = (url, state) => {
	replace({ url: url === '' ? page.url.href : hrefOf(url), state });
	return Promise.resolve();
};

export const onNavigate: typeof Navigation.onNavigate = () => {};

export async function resetRouter(url: string = START): Promise<void> {
	entries = [{ url: hrefOf(url), state: {} }];
	at = 0;
	navigations.length = 0;
	page.params = {};
	page.status = 200;
	show(entries[0]);
	const { resetNavigation } = await import('#lib/navigation/navigation.js');
	resetNavigation();
}

page satisfies Pick<typeof State.page, keyof FakePage>;
