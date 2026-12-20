import { SvelteMap } from 'svelte/reactivity';

const heights = new SvelteMap<Element, number>();

export function fabHeight(): number {
	return Math.max(0, ...heights.values());
}

export function dockFab(element: Element): () => void {
	const measure = () => heights.set(element, element.getBoundingClientRect().height);
	const observer = new ResizeObserver(measure);
	measure();
	observer.observe(element);
	return () => {
		observer.disconnect();
		heights.delete(element);
	};
}
