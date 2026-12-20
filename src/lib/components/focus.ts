let keyboard = false;

if (typeof window !== 'undefined') {
	addEventListener('pointerdown', () => (keyboard = false), true);
	addEventListener('keydown', (event) => (keyboard ||= movesFocus(event)), true);
}

function movesFocus(event: KeyboardEvent): boolean {
	if (event.key === 'Tab' || event.key === 'Escape') return true;
	const target = event.target as HTMLElement | null;
	const typing = !!target?.closest('input, textarea, [contenteditable]');
	return (
		!typing && ['Enter', ' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)
	);
}

export function giveFocus(element: HTMLElement): void {
	element.focus({ focusVisible: keyboard });
}

const FOCUSABLE =
	'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function focusables(box: HTMLElement): HTMLElement[] {
	return [...box.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
		(element) => element.getClientRects().length > 0
	);
}

export function keepTabInside(event: KeyboardEvent, box: HTMLElement): void {
	if (event.key !== 'Tab') return;
	const list = focusables(box);
	const at = document.activeElement;
	if (!list.length) {
		event.preventDefault();
		return;
	}
	const first = list[0];
	const last = list[list.length - 1];
	if (event.shiftKey && (at === first || at === box)) {
		event.preventDefault();
		last.focus();
	} else if (!event.shiftKey && at === last) {
		event.preventDefault();
		first.focus();
	}
}

export function takeFocus(
	box: HTMLElement | undefined,
	{ first = false }: { first?: boolean } = {}
): () => void {
	const opener = document.activeElement;
	if (box && !box.contains(document.activeElement)) giveFocus((first && focusables(box)[0]) || box);
	return () => {
		if (opener instanceof HTMLElement && opener.isConnected) giveFocus(opener);
	};
}
