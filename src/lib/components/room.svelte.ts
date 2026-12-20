let snackbar = $state(0);

export function snackbarHeight(): number {
	return snackbar;
}

export function dockSnackbar(element: Element): () => void {
	const measure = () => (snackbar = element.getBoundingClientRect().height);
	const observer = new ResizeObserver(measure);
	measure();
	observer.observe(element);
	return () => {
		observer.disconnect();
		snackbar = 0;
	};
}
