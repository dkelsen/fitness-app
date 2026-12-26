const SHIELD_MS = 600;

export function shield(button: EventTarget | null): void {
	const box = (button as Element).getBoundingClientRect();
	const swallow = (event: MouseEvent) => {
		const { clientX: x, clientY: y } = event;
		if (x < box.left || x > box.right || y < box.top || y > box.bottom) return;
		event.preventDefault();
		event.stopPropagation();
	};
	const types = ['mousedown', 'click'] as const;
	for (const type of types) addEventListener(type, swallow, true);
	setTimeout(() => {
		for (const type of types) removeEventListener(type, swallow, true);
	}, SHIELD_MS);
}

export function bringIntoView(element: Element | null | undefined, smooth = true): void {
	const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
	element?.scrollIntoView({ block: 'nearest', behavior: smooth && !still ? 'smooth' : 'instant' });
}
