// Keyboard focus for the modal surfaces: Sheet, FullScreenDialog and BasicDialog
// (touch-targets-and-accessibility.md rule 9).

const FOCUSABLE =
	'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Keeps Tab and Shift+Tab inside `box`: Tab on the last element goes to the first, and
 * Shift+Tab on the first goes to the last. Call it on the box's keydown.
 */
export function keepTabInside(event: KeyboardEvent, box: HTMLElement): void {
	if (event.key !== 'Tab') return;
	const list = [...box.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
		(element) => element.getClientRects().length > 0
	);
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

/**
 * Moves focus into `box` unless it is there already, and gives it back to the element that
 * had it when the returned function runs. For a surface's onMount.
 */
export function takeFocus(box: HTMLElement | undefined): () => void {
	const opener = document.activeElement;
	if (box && !box.contains(document.activeElement)) box.focus();
	return () => {
		if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
	};
}
