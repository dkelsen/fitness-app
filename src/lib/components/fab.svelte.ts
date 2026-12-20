import { SvelteMap } from 'svelte/reactivity';
import { watchHeight } from './watch-height.js';

const heights = new SvelteMap<Element, number>();

export function fabHeight(): number {
	return Math.max(0, ...heights.values());
}

export function dockFab(element: Element): () => void {
	const stop = watchHeight(element, (height) => heights.set(element, height));
	return () => {
		stop();
		heights.delete(element);
	};
}
