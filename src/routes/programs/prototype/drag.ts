// PROTOTYPE (issue #12): drag a row by its handle to reorder a list. Rows are the
// elements inside `list` that have a data-row attribute, in list order.

/**
 * Starts a drag from a handle's pointerdown. While the pointer moves, it calls
 * onmove(from, to) each time the row passes the middle of a neighbour; onend(at) on
 * release. The target is the number of other rows whose middle is above the pointer,
 * so rows of different heights do not jitter back and forth.
 */
export function dragRow(
	e: PointerEvent,
	from: number,
	list: HTMLElement,
	onmove: (from: number, to: number) => void,
	onend: (at: number) => void = () => {}
) {
	e.preventDefault();
	e.stopPropagation();
	let at = from;

	const move = (ev: PointerEvent) => {
		const rows = [...list.querySelectorAll<HTMLElement>('[data-row]')];
		let to = 0;
		rows.forEach((row, i) => {
			if (i === at) return;
			const box = row.getBoundingClientRect();
			if (ev.clientY > box.top + box.height / 2) to++;
		});
		if (to !== at) {
			onmove(at, to);
			at = to;
		}
		// Scroll the page when the finger nears the top or bottom edge.
		if (ev.clientY < 90) window.scrollBy(0, -8);
		else if (ev.clientY > window.innerHeight - 110) window.scrollBy(0, 8);
	};
	const end = () => {
		window.removeEventListener('pointermove', move);
		window.removeEventListener('pointerup', end);
		window.removeEventListener('pointercancel', end);
		onend(at);
	};
	window.addEventListener('pointermove', move);
	window.addEventListener('pointerup', end);
	window.addEventListener('pointercancel', end);
}
