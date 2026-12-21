import { watchHeight } from './watch-height.js';

let height = $state(0);

export function snackbarHeight(): number {
	return height;
}

export function dockSnackbar(element: Element): () => void {
	const stop = watchHeight(element, (shown) => (height = shown));
	return () => {
		stop();
		height = 0;
	};
}
