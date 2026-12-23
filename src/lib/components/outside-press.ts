export interface SwallowOptions {
	keepFocus?: boolean;
}

export function swallowClickOfPress(
	target: EventTarget,
	{ keepFocus = false }: SwallowOptions = {}
): () => void {
	const swallow = (event: Event) => {
		event.preventDefault();
		event.stopPropagation();
		stop();
	};
	const holdFocus = (event: Event) => event.preventDefault();
	const stop = () => {
		target.removeEventListener('mousedown', holdFocus, true);
		target.removeEventListener('click', swallow, true);
		target.removeEventListener('pointerdown', stop, true);
		target.removeEventListener('keydown', stop, true);
	};
	if (keepFocus) target.addEventListener('mousedown', holdFocus, true);
	target.addEventListener('click', swallow, true);
	target.addEventListener('pointerdown', stop, true);
	target.addEventListener('keydown', stop, true);
	return stop;
}
