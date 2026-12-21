import type { Attachment } from 'svelte/attachments';

const MOVE_PX = 4;

export const comeBackOnScrollUp: Attachment<HTMLElement> = (bar) => {
	const root = document.getElementById('page-scroll');
	if (!root) return;
	let last = root.scrollTop;
	function scroll() {
		const y = root!.scrollTop;
		const pinned = bar.getBoundingClientRect().top <= parseFloat(getComputedStyle(bar).top) + 1;
		bar.classList.toggle('pinned', pinned && y > 0);
		if (Math.abs(y - last) < MOVE_PX) return;
		bar.classList.toggle('away', y > last && pinned);
		last = y;
	}
	root.addEventListener('scroll', scroll, { passive: true });
	return () => root.removeEventListener('scroll', scroll);
};
