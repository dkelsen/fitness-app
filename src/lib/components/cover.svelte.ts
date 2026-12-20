import { SvelteSet } from 'svelte/reactivity';
import { watchHeight } from './watch-height.js';

const covers = new SvelteSet<Element>();
let navBar = $state(0);

export function navCovered(): boolean {
	return covers.size > 0;
}

export function navHeight(): number {
	return navCovered() ? 0 : navBar;
}

export function dockNav(element: Element): () => void {
	const stop = watchHeight(element, (height) => (navBar = height));
	return () => {
		stop();
		navBar = 0;
	};
}

export function coverNav(element: Element): () => void {
	covers.add(element);
	return () => covers.delete(element);
}
