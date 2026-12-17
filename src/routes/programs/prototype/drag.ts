// PROTOTYPE (issue #12): drag a row by its handle to reorder a list. Rows are the
// elements inside `list` that have a data-row attribute, in list order. The dragged row
// follows the finger; the list re-renders the others in their new places (animate them
// with animate:flip on the each block).

/** How far an element and its parent are moved by a CSS transform right now. */
function shift(el: HTMLElement): number {
	let y = 0;
	for (const node of [el, el.parentElement]) {
		if (!node) continue;
		const t = getComputedStyle(node).transform;
		if (t && t !== 'none') y += new DOMMatrix(t).m42;
	}
	return y;
}

/** Where the row sits in the layout, without any transform. */
function layoutTop(el: HTMLElement): number {
	return el.getBoundingClientRect().top - shift(el);
}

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
	const handle = e.currentTarget as HTMLElement;
	const row = handle.closest<HTMLElement>('[data-row]');
	if (!row) return;
	let at = from;
	const startY = e.clientY;
	const startTop = layoutTop(row);
	row.style.transition = 'none';
	row.style.zIndex = '10';
	row.style.position = 'relative';

	const follow = (y: number) => {
		row.style.transform = `translateY(${y - startY - (layoutTop(row) - startTop)}px)`;
	};

	const move = (ev: PointerEvent) => {
		const rows = [...list.querySelectorAll<HTMLElement>('[data-row]')];
		let to = 0;
		rows.forEach((other) => {
			if (other === row) return;
			const mid = layoutTop(other) + other.offsetHeight / 2;
			if (ev.clientY > mid) to++;
		});
		if (to !== at) {
			onmove(at, to);
			at = to;
		}
		follow(ev.clientY);
		// Scroll the list's scroll area when the finger nears the top or bottom edge.
		const scroller = list.closest('.scroll, [data-scroll]') ?? document.scrollingElement;
		if (ev.clientY < 90) scroller?.scrollBy(0, -8);
		else if (ev.clientY > window.innerHeight - 110) scroller?.scrollBy(0, 8);
	};
	const end = () => {
		window.removeEventListener('pointermove', move);
		window.removeEventListener('pointerup', end);
		window.removeEventListener('pointercancel', end);
		// Settle into the slot.
		row.style.transition = 'transform 0.18s ease-out';
		row.style.transform = '';
		setTimeout(() => {
			row.style.transition = '';
			row.style.zIndex = '';
		}, 200);
		onend(at);
	};
	window.addEventListener('pointermove', move);
	window.addEventListener('pointerup', end);
	window.addEventListener('pointercancel', end);
}
