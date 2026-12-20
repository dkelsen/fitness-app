import { SvelteMap } from 'svelte/reactivity';

const heights = new SvelteMap<Element, number>();

export function fabHeight(): number {
	return Math.max(0, ...heights.values());
}

export function dockFab(element: Element): () => void {
	const observer = new ResizeObserver(() =>
		heights.set(element, element.getBoundingClientRect().height)
	);
	observer.observe(element);
	return () => {
		observer.disconnect();
		heights.delete(element);
	};
}
