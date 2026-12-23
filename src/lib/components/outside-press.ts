const CAPTURE = { capture: true };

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
		target.removeEventListener('mousedown', holdFocus, CAPTURE);
		target.removeEventListener('click', swallow, CAPTURE);
		target.removeEventListener('pointerdown', stop, CAPTURE);
		target.removeEventListener('keydown', stop, CAPTURE);
	};
	if (keepFocus) target.addEventListener('mousedown', holdFocus, CAPTURE);
	target.addEventListener('click', swallow, CAPTURE);
	target.addEventListener('pointerdown', stop, CAPTURE);
	target.addEventListener('keydown', stop, CAPTURE);
	return stop;
}
