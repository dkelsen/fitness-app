import { SvelteURL } from 'svelte/reactivity';

interface FakePage {
	url: URL;
	params: Record<string, string>;
	state: App.PageState;
}

export const page: FakePage = $state({ url: new SvelteURL(location.href), params: {}, state: {} });

export function goto(_url: string, options?: { state?: App.PageState }): Promise<void> {
	if (options?.state) page.state = options.state;
	return Promise.resolve();
}

export function replaceState(_url: string, state: App.PageState): void {
	page.state = state;
}

export function pushState(_url: string, state: App.PageState): void {
	page.state = state;
}
