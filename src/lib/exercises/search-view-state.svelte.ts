import { openSheet } from '#lib/navigation/navigation.js';

export class SearchViewState {
	readonly hint = 'Search Exercises';
	query = $state('');
	from = $state<DOMRect>();
	#bar: HTMLElement | undefined;

	attach = (bar: HTMLElement) => {
		this.#bar = bar;
		return () => {
			if (this.#bar === bar) this.#bar = undefined;
		};
	};

	returnTo = () => this.#bar;

	open = (bar: HTMLElement) => {
		this.from = bar.getBoundingClientRect();
		this.query = '';
		void openSheet('search');
	};

	reopen = (query: string) => {
		this.query = query;
		this.from = undefined;
		void openSheet('search');
	};
}
