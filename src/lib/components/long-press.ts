import type { Attachment } from 'svelte/attachments';

export const LONG_PRESS_MS = 400;
const SLOP_PX = 10;

export function longPress(onhold: () => void, onlet?: () => void): Attachment<HTMLElement> {
	return (element) => {
		let timer: ReturnType<typeof setTimeout> | undefined;
		let start: { x: number; y: number } | undefined;
		let held = false;

		const down = (event: PointerEvent) => {
			held = false;
			if (event.pointerType === 'mouse' || event.button !== 0) return;
			start = { x: event.clientX, y: event.clientY };
			clearTimeout(timer);
			timer = setTimeout(() => {
				held = true;
				onhold();
			}, LONG_PRESS_MS);
		};
		const move = (event: PointerEvent) => {
			if (!start) return;
			if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > SLOP_PX) cancel();
		};
		const cancel = () => {
			clearTimeout(timer);
			start = undefined;
		};
		const up = () => {
			cancel();
			if (held) onlet?.();
		};
		const click = (event: MouseEvent) => {
			if (!held) return;
			held = false;
			event.preventDefault();
			event.stopImmediatePropagation();
		};
		const menu = (event: Event) => {
			if (start || held) event.preventDefault();
		};
		const forgetHoldOnKey = () => {
			held = false;
		};

		element.addEventListener('pointerdown', down);
		element.addEventListener('pointermove', move);
		element.addEventListener('pointerup', up);
		element.addEventListener('pointercancel', up);
		element.addEventListener('click', click, true);
		element.addEventListener('contextmenu', menu);
		element.addEventListener('keydown', forgetHoldOnKey, true);
		return () => {
			clearTimeout(timer);
			element.removeEventListener('pointerdown', down);
			element.removeEventListener('pointermove', move);
			element.removeEventListener('pointerup', up);
			element.removeEventListener('pointercancel', up);
			element.removeEventListener('click', click, true);
			element.removeEventListener('contextmenu', menu);
			element.removeEventListener('keydown', forgetHoldOnKey, true);
		};
	};
}
