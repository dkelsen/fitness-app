const FOCUSABLE =
	'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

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

export function takeFocus(box: HTMLElement | undefined): () => void {
	const opener = document.activeElement;
	if (box && !box.contains(document.activeElement)) box.focus();
	return () => {
		if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
	};
}
