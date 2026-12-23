import { motionMs } from '#lib/components/motion.js';

function shift(element: HTMLElement): number {
	let y = 0;
	for (const node of [element, element.parentElement]) {
		if (!node) continue;
		const { transform, position, top } = getComputedStyle(node);
		if (transform && transform !== 'none') y += new DOMMatrix(transform).m42;
		if (position === 'relative') y += parseFloat(top) || 0;
	}
	return y;
}

function layoutTop(element: HTMLElement): number {
	return element.getBoundingClientRect().top - shift(element);
}

export function slideRow(
	row: HTMLElement,
	{ from, to }: { from: DOMRect; to: DOMRect },
	{ duration, easing }: { duration: number; easing: (t: number) => number }
) {
	const dy = from.top - to.top;
	if (getComputedStyle(row).position === 'static') row.style.position = 'relative';
	return { duration, easing, css: (_t: number, u: number) => `top: ${u * dy}px` };
}

export const EDGE = 64;
export const MAX_SPEED = 16;

function scrollerOf(element: HTMLElement): HTMLElement {
	for (let node = element.parentElement; node; node = node.parentElement) {
		if (/(auto|scroll)/.test(getComputedStyle(node).overflowY)) return node;
	}
	return document.scrollingElement as HTMLElement;
}

export function visibleBand(scroller: HTMLElement): { top: number; bottom: number } {
	const box = scroller.getBoundingClientRect();
	let top = Math.max(box.top, 0);
	for (const element of scroller.querySelectorAll<HTMLElement>('header, [data-sticky]')) {
		if (getComputedStyle(element).position !== 'sticky') continue;
		const shown = element.getBoundingClientRect();
		if (shown.top <= top + 1 && shown.bottom > top) top = shown.bottom;
	}
	return { top, bottom: Math.min(box.bottom, innerHeight) };
}

export function edgeSpeed(y: number, band: { top: number; bottom: number }): number {
	const intoTop = band.top + EDGE - y;
	const intoBottom = y - (band.bottom - EDGE);
	if (intoTop > 0) return -Math.ceil((MAX_SPEED * Math.min(intoTop, EDGE)) / EDGE);
	if (intoBottom > 0) return Math.ceil((MAX_SPEED * Math.min(intoBottom, EDGE)) / EDGE);
	return 0;
}

export function dragRow(
	event: PointerEvent,
	list: HTMLElement,
	onmove: (to: number) => void,
	onend: (cancelled: boolean) => unknown
) {
	event.preventDefault();
	event.stopPropagation();
	const handle = event.currentTarget as HTMLElement;
	const row = handle.closest<HTMLElement>('[data-row]');
	if (!row) return;
	const scroller = scrollerOf(list);
	let at: number | undefined;
	let pointerY = event.clientY;
	const startY = event.clientY;
	const startTop = layoutTop(row);
	row.style.transition = 'none';
	row.style.zIndex = '10';
	row.style.position = 'relative';

	const grabbedAt = startY - startTop;

	const follow = (y: number) => {
		const box = list.getBoundingClientRect();
		const top = Math.min(Math.max(y - grabbedAt, box.top), box.bottom - row.offsetHeight);
		row.style.transform = `translateY(${top - layoutTop(row)}px)`;
	};

	const place = () => {
		const band = visibleBand(scroller);
		const y = Math.min(Math.max(pointerY, band.top), band.bottom);
		let to = 0;
		for (const other of list.querySelectorAll<HTMLElement>('[data-row]')) {
			if (other !== row && y > layoutTop(other) + other.offsetHeight / 2) to++;
		}
		if (to !== at) {
			onmove(to);
			at = to;
			queueMicrotask(() => queueMicrotask(() => follow(y)));
		}
		follow(y);
		const box = list.getBoundingClientRect();
		const speed = edgeSpeed(pointerY, band);
		if ((speed < 0 && box.top < band.top) || (speed > 0 && box.bottom > band.bottom))
			scroller.scrollBy(0, speed);
	};

	let frame = requestAnimationFrame(function tick() {
		place();
		frame = requestAnimationFrame(tick);
	});

	const move = (moved: PointerEvent) => {
		pointerY = moved.clientY;
		place();
	};

	const end = (cancelled: boolean) => {
		cancelAnimationFrame(frame);
		removeEventListener('pointermove', move);
		removeEventListener('pointerup', drop);
		removeEventListener('pointercancel', cancel);
		removeEventListener('popstate', cancel);
		row.style.transition = 'transform var(--motion-spatial-default) var(--motion-spatial)';
		row.style.transform = '';
		setTimeout(() => {
			row.style.transition = '';
			row.style.zIndex = '';
		}, motionMs('--motion-spatial-default'));
		onend(cancelled);
	};
	const drop = () => end(false);
	const cancel = () => end(true);

	addEventListener('pointermove', move);
	addEventListener('pointerup', drop);
	addEventListener('pointercancel', cancel);
	addEventListener('popstate', cancel);
}
