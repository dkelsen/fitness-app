import { motionMs } from '#lib/components/motion.js';

function shift(element: HTMLElement): number {
	const { transform, top } = getComputedStyle(element);
	return new DOMMatrix(transform).m42 + (parseFloat(top) || 0);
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
	row.style.position = 'relative';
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

export const TOUCH_HOLD_MS = 150;
const HOLD_SLOP_PX = 8;

export function dragHandle(ongrab: (handle: HTMLElement, y: number) => void) {
	return (handle: HTMLElement) => {
		let waiting: AbortController | undefined;
		let byFinger = false;
		let grabbed = false;

		const stopWaiting = () => waiting?.abort();

		function down(event: PointerEvent) {
			if (event.button !== 0) return;
			event.preventDefault();
			event.stopPropagation();
			stopWaiting();
			byFinger = event.pointerType === 'touch' || event.pointerType === 'pen';
			grabbed = false;
			if (!byFinger) return ongrab(handle, event.clientY);

			const { pointerId, clientX, clientY } = event;
			const listening = (waiting = new AbortController());
			const options = { signal: listening.signal };
			const timer = setTimeout(() => {
				listening.abort();
				grabbed = true;
				ongrab(handle, clientY);
			}, TOUCH_HOLD_MS);
			listening.signal.addEventListener('abort', () => clearTimeout(timer));
			const over = (other: PointerEvent) => {
				if (other.pointerId === pointerId) listening.abort();
			};
			const move = (moved: PointerEvent) => {
				if (Math.hypot(moved.clientX - clientX, moved.clientY - clientY) > HOLD_SLOP_PX)
					over(moved);
			};
			addEventListener('pointermove', move, options);
			addEventListener('pointerup', over, options);
			addEventListener('pointercancel', over, options);
			addEventListener('popstate', stopWaiting, options);
		}
		const keepPageStill = (event: TouchEvent) => {
			if (grabbed && event.cancelable) event.preventDefault();
		};
		const refuseMenu = (event: Event) => {
			if (byFinger) event.preventDefault();
		};

		handle.addEventListener('pointerdown', down);
		handle.addEventListener('touchmove', keepPageStill, { passive: false });
		handle.addEventListener('contextmenu', refuseMenu);
		return () => {
			stopWaiting();
			handle.removeEventListener('pointerdown', down);
			handle.removeEventListener('touchmove', keepPageStill);
			handle.removeEventListener('contextmenu', refuseMenu);
		};
	};
}

export function dragRow(
	handle: HTMLElement,
	startY: number,
	list: HTMLElement,
	onmove: (to: number) => void,
	onend: (cancelled: boolean) => unknown
) {
	const row = handle.closest('[data-row]') as HTMLElement;
	const scroller = scrollerOf(list);
	let at: number | undefined;
	let pointerY = startY;
	const startTop = layoutTop(row);
	row.style.transition = '';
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
		listening.abort();
		row.style.transition = 'transform var(--motion-spatial-default) var(--motion-spatial)';
		row.style.transform = '';
		setTimeout(() => (row.style.zIndex = ''), motionMs('--motion-spatial-default'));
		onend(cancelled);
	};
	const drop = () => end(false);
	const cancel = () => end(true);

	const listening = new AbortController();
	const options = { signal: listening.signal };
	addEventListener('pointermove', move, options);
	addEventListener('pointerup', drop, options);
	addEventListener('pointercancel', cancel, options);
	addEventListener('popstate', cancel, options);
}
