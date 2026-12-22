import type { Attachment } from 'svelte/attachments';

export const actOnlyOnOwnPress: Attachment<HTMLElement> = (element) => {
	let pressedHere = false;
	const down = (event: PointerEvent) => {
		pressedHere = event.target instanceof Node && element.contains(event.target);
	};
	const click = (event: MouseEvent) => {
		const fromKeys = event.detail === 0;
		const own = pressedHere;
		pressedHere = false;
		if (fromKeys || own) return;
		event.preventDefault();
		event.stopImmediatePropagation();
	};
	document.addEventListener('pointerdown', down, true);
	element.addEventListener('click', click, true);
	return () => {
		document.removeEventListener('pointerdown', down, true);
		element.removeEventListener('click', click, true);
	};
};
