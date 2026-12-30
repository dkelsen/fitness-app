import type * as Navigation from '$app/navigation';
import type * as State from '$app/state';
import { flushSync, onDestroy, settled } from 'svelte';
import { SvelteURL } from 'svelte/reactivity';

interface Entry {
	url: string;
	state: App.PageState;
	opened?: boolean;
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

type AfterNavigate = Parameters<typeof Navigation.afterNavigate>[0];
type AfterNavigation = Parameters<AfterNavigate>[0];

let afterNavigations: AfterNavigate[] = [];

export const afterNavigate: typeof Navigation.afterNavigate = (callback) => {
	afterNavigations.push(callback);
	onDestroy(() => (afterNavigations = afterNavigations.filter((other) => other !== callback)));
};

const targetOf = (url: string) => ({ url: new URL(url), params: {}, route: { id: null } });

const tellPages = (navigation: AfterNavigation) => {
	for (const callback of afterNavigations) callback(navigation);
};

async function navigate(
	type: 'goto' | 'link',
	entry: Entry,
	{ replaces = false, shallow = false }
) {
	const from = entries[at].url;
	if (replaces) replace(entry);
	else push(entry);
	await settled();
	if (entries[at] !== entry) return;
	tellPages({
		type,
		shallow,
		from: targetOf(from),
		to: targetOf(entry.url),
		willUnload: false,
		complete: Promise.resolve()
	} as AfterNavigation);
}

function traverse(delta: number) {
	const target = at + delta;
	if (target < 0 || target >= entries.length) return;
	setTimeout(() => {
		const from = entries[at].url;
		at = target;
		show(entries[at]);
		dispatchEvent(new PopStateEvent('popstate', { state: null }));
		if (from === entries[at].url) return;
		flushSync();
		const navigation = {
			type: 'popstate',
			delta,
			from: targetOf(from),
			to: targetOf(entries[at].url),
			willUnload: false,
			complete: Promise.resolve()
		} as AfterNavigation;
		tellPages(navigation);
	});
}

let held: Promise<void> | undefined;
let letGo = () => {};

export function holdHistory(): () => void {
	held = new Promise((resolve) => {
		letGo = () => {
			held = undefined;
			resolve();
		};
	});
	return letGo;
}

export const ELSEWHERE = 'http://elsewhere.test/';

export const entryUrl = () => new SvelteURL(entries[at].url);

export const isNewEntry = () => !!entries[at].opened;

export const replaceEntry = (url: string) => replace({ url: hrefOf(url), state: {}, opened: true });

export const openEntry = (url: string) => push({ url: hrefOf(url), state: {}, opened: true });

export const go = async (delta: number) => {
	if (held) await held;
	await new Promise<void>((resolve) => {
		addEventListener('popstate', () => resolve(), { once: true });
		traverse(delta);
	});
};

export const leaveFor = (url: string) => replace({ url: hrefOf(url), state: {} });

export const back = () => go(-1);

export const reloads: string[] = [];

export const reload = () => {
	reloads.push(page.url.href);
};

export const hasLeftTheApp = () => page.url.origin !== location.origin;

addEventListener('click', (event) => {
	const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
	if (!link || event.defaultPrevented || event.button !== 0) return;
	if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
	const href = hrefOf(link.getAttribute('href') ?? '');
	if (new URL(href).origin !== location.origin) return;
	event.preventDefault();
	notePath(href);
	const replaces = link.matches('[data-sveltekit-replacestate]');
	void navigate('link', { url: href, state: {} }, { replaces });
});

function notePath(href: string) {
	const { pathname, search, hash } = new SvelteURL(href);
	navigations.push(pathname + search + hash);
}

export const goto: typeof Navigation.goto = (url, options = {}) => {
	const entry = { url: hrefOf(url), state: options.state ?? {} };
	if (!options.shallow) notePath(entry.url);
	const replaces = options.replace ?? options.replaceState;
	return navigate('goto', entry, { replaces, shallow: options.shallow });
};

export const preloadCode: typeof Navigation.preloadCode = () => Promise.resolve();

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
	reloads.length = 0;
	letGo();
	page.params = {};
	page.status = 200;
	show(entries[0]);
	const { resetNavigation } = await import('#lib/navigation/navigation.js');
	resetNavigation();
}

export async function openAppFromElsewhere(path: string): Promise<void> {
	await resetRouter(ELSEWHERE);
	openEntry(new SvelteURL(path, START).href);
	const { climbToOpenedPage, startAtHome } = await import('#lib/navigation/navigation.js');
	startAtHome();
	await climbToOpenedPage();
}

page satisfies Pick<typeof State.page, keyof FakePage>;
