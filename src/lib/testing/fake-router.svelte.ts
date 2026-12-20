import { SvelteURL } from 'svelte/reactivity';

export const page = $state<{ url: URL; state: App.PageState }>({
	url: new SvelteURL(location.href),
	state: {}
});

addEventListener('popstate', (event: PopStateEvent) => {
	page.state = (event.state as App.PageState | null) ?? {};
});

export function goto(
	_url: string,
	options: { state?: App.PageState; shallow?: boolean } = {}
): Promise<void> {
	const state = $state.snapshot(options.state ?? {});
	history.pushState(state, '');
	page.state = state;
	return Promise.resolve();
}

export function replaceState(_url: string, state: App.PageState): Promise<void> {
	history.replaceState($state.snapshot(state), '');
	page.state = state;
	return Promise.resolve();
}

export function resetRouter(): void {
	history.replaceState({}, '');
	page.state = {};
}
