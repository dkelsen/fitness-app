import type { Readable } from 'svelte/store';

/**
 * The newest value of a view. It reads the view again each time the app becomes visible,
 * because a view that says "Today" goes stale without a change of the records.
 */
export function shownView<T>(view: () => Readable<T | undefined> | undefined) {
	let value = $state.raw<T>();
	let shows = $state(0);

	$effect(() => {
		const onChange = () => {
			if (document.visibilityState === 'visible') shows++;
		};
		document.addEventListener('visibilitychange', onChange);
		return () => document.removeEventListener('visibilitychange', onChange);
	});

	$effect(() => {
		void shows;
		return view()?.subscribe((next) => {
			if (next !== undefined) value = next;
		});
	});

	return {
		get value() {
			return value;
		}
	};
}
