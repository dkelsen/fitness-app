const CAPTURE = { capture: true };

export interface SwallowOptions {
	keepFocus?: boolean;
	from?: { x: number; y: number };
	slop?: number;
}

export function swallowClickOfPress(
	target: EventTarget,
	{ keepFocus = false, from, slop = Infinity }: SwallowOptions = {}
): () => void {
	const swallow = (event: Event) => {
		if ((event as UIEvent).detail === 0) return;
		event.preventDefault();
		event.stopPropagation();
		stop();
	};
	const holdFocus = (event: Event) => event.preventDefault();
	const moved = (event: Event) => {
		const { clientX, clientY } = event as PointerEvent;
		if (from && Math.hypot(clientX - from.x, clientY - from.y) >= slop) stop();
	};
	const stop = () => {
		target.removeEventListener('mousedown', holdFocus, CAPTURE);
		target.removeEventListener('click', swallow, CAPTURE);
		target.removeEventListener('pointermove', moved, CAPTURE);
		target.removeEventListener('pointerdown', stop, CAPTURE);
		target.removeEventListener('pointercancel', stop, CAPTURE);
	};
	if (keepFocus) target.addEventListener('mousedown', holdFocus, CAPTURE);
	target.addEventListener('click', swallow, CAPTURE);
	if (from) target.addEventListener('pointermove', moved, CAPTURE);
	target.addEventListener('pointerdown', stop, CAPTURE);
	target.addEventListener('pointercancel', stop, CAPTURE);
	return stop;
}
