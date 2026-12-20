import { SvelteSet } from 'svelte/reactivity';

const covers = new SvelteSet<Element>();

export function navCovered(): boolean {
	return covers.size > 0;
}

export function coverNav(element: Element): () => void {
	covers.add(element);
	return () => covers.delete(element);
}
