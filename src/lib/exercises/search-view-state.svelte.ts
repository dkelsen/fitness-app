import { goto, replaceState } from '$app/navigation';
import { page } from '$app/state';
import {
	cameByMenuTo,
	closeSheetsFrom,
	isSheetOpen,
	openSheet
} from '#lib/navigation/navigation.js';

export class SearchViewState {
	readonly hint = 'Search Exercises';
	query = $state('');
	from = $state<DOMRect>();
	focus = $state(true);
	resultLeft = $state<string>();
	#bar: HTMLElement | undefined;
	#leaving = false;

	attach = (bar: HTMLElement) => {
		this.#bar = bar;
		return () => {
			if (this.#bar === bar) this.#bar = undefined;
		};
	};

	returnTo = () => this.#bar;

	open = (bar: HTMLElement) => {
		this.focus = true;
		this.resultLeft = undefined;
		this.from = bar.getBoundingClientRect();
		this.query = '';
		void openSheet('search');
	};

	openResult = async (path: string) => {
		const text = this.query;
		this.#leaving = true;
		await closeSheetsFrom('search');
		await replaceState('', { sheets: page.state.sheets, search: text, searchResult: path });
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- the caller resolves it
		await goto(path);
	};

	reopenOnBack = () => {
		const text = page.state.search;
		const byMenu = cameByMenuTo(page.url.pathname);
		if (text === undefined || this.#leaving || isSheetOpen('search')) return;
		if (byMenu) {
			void replaceState('', { sheets: page.state.sheets });
			return;
		}
		this.focus = false;
		this.resultLeft = page.state.searchResult;
		void replaceState('', { sheets: page.state.sheets }).then(() => this.#reopen(text));
	};

	#reopen(query: string) {
		this.query = query;
		this.from = undefined;
		void openSheet('search');
	}
}
