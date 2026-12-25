import type { Attachment } from 'svelte/attachments';

const MOVE_PX = 4;

function scrollerOf(bar: HTMLElement): HTMLElement | null {
	for (let at = bar.parentElement; at; at = at.parentElement) {
		if (at.id === 'page-scroll') return at;
		const overflow = getComputedStyle(at).overflowY;
		if (overflow === 'auto' || overflow === 'scroll') return at;
	}
	return document.getElementById('page-scroll');
}

export const comeBackOnScrollUp: Attachment<HTMLElement> = (bar) => {
	bar.classList.add('scroll-back');
	const root = scrollerOf(bar);
	if (!root) return;
	let last = root.scrollTop;
	function scroll() {
		const y = root!.scrollTop;
		const edge = bar.getBoundingClientRect().top - root!.getBoundingClientRect().top;
		const inset = parseFloat(getComputedStyle(root!).paddingTop) || 0;
		const pinned = edge <= parseFloat(getComputedStyle(bar).top) + inset + 1;
		bar.classList.toggle('pinned', pinned && y > 0);
		if (Math.abs(y - last) >= MOVE_PX) {
			const typing =
				document.activeElement instanceof HTMLInputElement && bar.contains(document.activeElement);
			bar.classList.toggle('away', y > last && pinned && !typing);
			last = y;
		}
		const shown = pinned && y > 0 && !bar.classList.contains('away');
		root!.style.setProperty('--bar-room', shown ? `${bar.offsetHeight}px` : '0px');
	}
	root.addEventListener('scroll', scroll, { passive: true });
	return () => {
		root.removeEventListener('scroll', scroll);
		root.style.removeProperty('--bar-room');
	};
};
