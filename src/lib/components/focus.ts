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

function whenGone(item: Element, root: Element, then: () => void): void {
	const stop = () => {
		observer.disconnect();
		removeEventListener('pointerdown', stop, true);
		removeEventListener('keydown', stop, true);
	};
	const observer = new MutationObserver(() => {
		if (item.isConnected) return;
		stop();
		then();
	});
	observer.observe(root, { childList: true, subtree: true });
	addEventListener('pointerdown', stop, true);
	addEventListener('keydown', stop, true);
}

export async function keepFocusNear(
	item: HTMLElement,
	rows: string,
	remove: () => Promise<boolean>
): Promise<boolean> {
	const region = item.closest<HTMLElement>('main, [role=dialog]');
	const siblings = [...(region ?? document).querySelectorAll(rows)];
	const at = siblings.indexOf(item);
	const near = [...siblings.slice(at + 1), ...siblings.slice(0, at).reverse()]
		.map((element) => element.querySelector('a[href]')?.getAttribute('href'))
		.filter((href) => href !== undefined && href !== null);
	const removed = await remove();
	if (!removed) return removed;
	const moveFocus = () => {
		const now = document.activeElement;
		if (now && now !== document.body && now.isConnected) return;
		const link = near
			.map((href) => region?.querySelector<HTMLElement>(`a[href="${CSS.escape(href)}"]`))
			.find((element) => element);
		const target = link ?? region;
		if (target) giveFocus(target);
	};
	if (item.isConnected) whenGone(item, region ?? document.body, moveFocus);
	else moveFocus();
	return removed;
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
