import type { Attachment } from 'svelte/attachments';

const SHORTEST_PRESS_MS = 120;

export const pressLayer: Attachment<HTMLElement> = (node) => {
	let since = 0;
	let timer: ReturnType<typeof setTimeout> | undefined;
	function down(event: PointerEvent) {
		if (event.button !== 0 || node.querySelector(':disabled')) return;
		clearTimeout(timer);
		since = performance.now();
		node.classList.add('pressed');
	}
	function up() {
		if (!node.classList.contains('pressed')) return;
		const left = SHORTEST_PRESS_MS - (performance.now() - since);
		clearTimeout(timer);
		timer = setTimeout(() => node.classList.remove('pressed'), Math.max(0, left));
	}
	node.addEventListener('pointerdown', down);
	for (const type of ['pointerup', 'pointercancel', 'pointerleave'] as const)
		node.addEventListener(type, up);
	return () => {
		clearTimeout(timer);
		node.removeEventListener('pointerdown', down);
		for (const type of ['pointerup', 'pointercancel', 'pointerleave'] as const)
			node.removeEventListener(type, up);
	};
};
