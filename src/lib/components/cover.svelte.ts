import { SvelteSet } from 'svelte/reactivity';

const covers = new SvelteSet<Element>();
let navBar = $state(0);

export function navCovered(): boolean {
	return covers.size > 0;
}

export function navHeight(): number {
	return navCovered() ? 0 : navBar;
}

export function dockNav(element: Element): () => void {
	const observer = new ResizeObserver(() => (navBar = element.getBoundingClientRect().height));
	observer.observe(element);
	return () => {
		observer.disconnect();
		navBar = 0;
	};
}

export function coverNav(element: Element): () => void {
	covers.add(element);
	return () => covers.delete(element);
}
