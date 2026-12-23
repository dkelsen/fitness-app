import type { Attachment } from 'svelte/attachments';

const RELEASES = ['pointerup', 'pointercancel', 'pointerleave'] as const;

export const pressLayer: Attachment<HTMLElement> = (node) => {
	function down(event: PointerEvent) {
		if (event.button !== 0 || node.querySelector(':disabled')) return;
		node.classList.add('pressed');
	}
	function up() {
		node.classList.remove('pressed');
	}
	node.addEventListener('pointerdown', down);
	for (const type of RELEASES) node.addEventListener(type, up);
	return () => {
		node.removeEventListener('pointerdown', down);
		for (const type of RELEASES) node.removeEventListener(type, up);
	};
};
