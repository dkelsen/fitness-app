export function watchHeight(element: Element, report: (height: number) => void): () => void {
	const measure = () => report(element.getBoundingClientRect().height);
	const observer = new ResizeObserver(measure);
	measure();
	observer.observe(element);
	return () => observer.disconnect();
}
