import { motionMs } from '#lib/components/motion.js';

function shift(element: HTMLElement): number {
	let y = 0;
	for (const node of [element, element.parentElement]) {
		if (!node) continue;
		const transform = getComputedStyle(node).transform;
		if (transform && transform !== 'none') y += new DOMMatrix(transform).m42;
	}
	return y;
}

function layoutTop(element: HTMLElement): number {
	return element.getBoundingClientRect().top - shift(element);
}

const EDGE = 96;

export function dragRow(
	event: PointerEvent,
	from: number,
	list: HTMLElement,
	onmove: (from: number, to: number) => void,
	onend: (at: number, cancelled: boolean) => unknown
) {
	event.preventDefault();
	event.stopPropagation();
	const handle = event.currentTarget as HTMLElement;
	const row = handle.closest<HTMLElement>('[data-row]');
	if (!row) return;
	let at = from;
	const startY = event.clientY;
	const startTop = layoutTop(row);
	row.style.transition = 'none';
	row.style.zIndex = '10';
	row.style.position = 'relative';

	const follow = (y: number) => {
		row.style.transform = `translateY(${y - startY - (layoutTop(row) - startTop)}px)`;
	};

	const move = (moved: PointerEvent) => {
		let to = 0;
		for (const other of list.querySelectorAll<HTMLElement>('[data-row]')) {
			if (other !== row && moved.clientY > layoutTop(other) + other.offsetHeight / 2) to++;
		}
		if (to !== at) {
			onmove(at, to);
			at = to;
		}
		follow(moved.clientY);
		if (moved.clientY < EDGE) scrollBy(0, -8);
		else if (moved.clientY > innerHeight - EDGE) scrollBy(0, 8);
	};

	const end = (cancelled: boolean) => {
		removeEventListener('pointermove', move);
		removeEventListener('pointerup', drop);
		removeEventListener('pointercancel', cancel);
		row.style.transition = 'transform var(--motion-spatial-default) var(--motion-spatial)';
		row.style.transform = '';
		setTimeout(() => {
			row.style.transition = '';
			row.style.zIndex = '';
		}, motionMs('--motion-spatial-default'));
		onend(cancelled ? from : at, cancelled);
	};
	const drop = () => end(false);
	const cancel = () => end(true);

	addEventListener('pointermove', move);
	addEventListener('pointerup', drop);
	addEventListener('pointercancel', cancel);
}
