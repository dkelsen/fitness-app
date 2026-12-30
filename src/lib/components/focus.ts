import { isLeaving } from './motion.js';

let keyboard = false;
let pressed: Element | null | undefined;

if (typeof window !== 'undefined') {
	const press = (event: PointerEvent) => {
		keyboard = false;
		pressed = event.target instanceof Element ? event.target.closest(FOCUSABLE) : undefined;
	};
	const key = (event: KeyboardEvent) => {
		keyboard ||= movesFocus(event);
		pressed = undefined;
	};
	addEventListener('pointerdown', press, true);
	addEventListener('keydown', key, true);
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

function hrefsNear(item: HTMLElement, rows: string): string[] {
	const region = item.closest<HTMLElement>('main, [role=dialog]');
	const siblings = [...(region ?? document).querySelectorAll(rows)];
	const at = siblings.indexOf(item);
	return [...siblings.slice(at + 1), ...siblings.slice(0, at).reverse()]
		.map((element) => element.querySelector('a[href]')?.getAttribute('href'))
		.filter((href) => href !== undefined && href !== null);
}

const linkIn = (root: ParentNode, hrefs: string[]) =>
	hrefs
		.map((href) => root.querySelector<HTMLElement>(`a[href="${CSS.escape(href)}"]`))
		.find((element) => element) ?? undefined;

const rowsNearLeft = new Map<string, string[]>();

export function noteRowsNear(link: HTMLElement, rows: string): void {
	const item = link.closest<HTMLElement>(rows);
	const href = link.getAttribute('href');
	if (item && href) rowsNearLeft.set(href, hrefsNear(item, rows));
}

export async function keepFocusNear(
	item: HTMLElement,
	rows: string,
	remove: () => Promise<boolean>
): Promise<boolean> {
	const region = item.closest<HTMLElement>('main, [role=dialog]');
	const near = hrefsNear(item, rows);
	const removed = await remove();
	if (!removed) return removed;
	const moveFocus = () => {
		const now = document.activeElement;
		if (now && now !== document.body && now.isConnected) return;
		const target = (region && linkIn(region, near)) ?? region;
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

const radio = (element: Element | null): element is HTMLInputElement =>
	element instanceof HTMLInputElement && element.type === 'radio' && element.name !== '';

function oneStop(at: Element | null, stop: HTMLElement): boolean {
	if (at === stop) return true;
	return radio(at) && radio(stop) && at.name === stop.name && at.form === stop.form;
}

export function inertBehind(box: HTMLElement, ...keep: (Element | undefined)[]): () => void {
	const made: HTMLElement[] = [];
	for (let node: HTMLElement = box; node.parentElement; node = node.parentElement) {
		for (const other of node.parentElement.children) {
			if (other === node || keep.includes(other) || !(other instanceof HTMLElement)) continue;
			if (other.inert) continue;
			other.inert = true;
			made.push(other);
		}
		if (node.parentElement === document.body) break;
	}
	return () => made.forEach((element) => (element.inert = false));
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
	if (event.shiftKey && (oneStop(at, first) || at === box)) {
		event.preventDefault();
		entryOf(last, list).focus();
	} else if (!event.shiftKey && oneStop(at, last)) {
		event.preventDefault();
		entryOf(first, list).focus();
	}
}

function entryOf(stop: HTMLElement, list: HTMLElement[]): HTMLElement {
	if (!radio(stop)) return stop;
	return (
		list.find((element) => oneStop(element, stop) && radio(element) && element.checked) ?? stop
	);
}

const DIALOG = '[role=dialog], [role=alertdialog]';

const openers = new Map<HTMLElement, Element | null>();

function openerNow(): Element | null {
	const now = document.activeElement;
	for (const [box, opener] of openers) {
		if (isLeaving(box) && (now === document.body || box.contains(now))) return opener;
	}
	return pressed && now?.contains(pressed) ? pressed : now;
}

function inAnotherOpenDialog(box: HTMLElement | undefined): boolean {
	const dialog = document.activeElement?.closest<HTMLElement>(DIALOG);
	return !!dialog && dialog !== box && !isLeaving(dialog);
}

export function takeFocus(
	box: HTMLElement | undefined,
	{ first = false }: { first?: boolean } = {}
): () => void {
	const opener = openerNow();
	if (box) openers.set(box, opener);
	if (box && !box.contains(document.activeElement)) giveFocus((first && focusables(box)[0]) || box);
	const stop = box && focusOnReturn(box);
	return () => {
		stop?.();
		if (box) openers.delete(box);
		if (inAnotherOpenDialog(box)) return;
		if (opener instanceof HTMLElement && opener.isConnected) giveFocus(opener);
	};
}

export function focusOnReturn(box: HTMLElement): () => void {
	const inside = () => (box.contains(document.activeElement) ? document.activeElement : null);
	let last = inside();
	const note = () => (last = inside());
	const observer = new MutationObserver(() => {
		if (box.inert || inside()) return;
		giveFocus(last instanceof HTMLElement && last.isConnected ? last : box);
	});
	box.addEventListener('focusin', note);
	observer.observe(box, { attributeFilter: ['inert'] });
	return () => {
		observer.disconnect();
		box.removeEventListener('focusin', note);
	};
}

const DIALOG_OPENS_MS = 50;

export function focusWhenOpen(field: HTMLElement, open: () => boolean = () => true): () => void {
	const timer = setTimeout(() => {
		const inAnotherField = document.activeElement?.matches('input, textarea');
		if (!inAnotherField && open()) field.focus();
	}, DIALOG_OPENS_MS);
	return () => clearTimeout(timer);
}

const WAIT_FOR_LIST_MS = 1000;

const pageRegion = () => document.querySelector<HTMLElement>('main');

export function focusAfterBack(left: string, root = pageRegion() ?? undefined): void {
	if (!root) return;
	const hrefs = [left, ...(rowsNearLeft.get(left) ?? [])];
	let given: HTMLElement | undefined;
	const focus = () => {
		const now = document.activeElement;
		if (now && now !== root && now !== document.body && now.isConnected) return;
		given = linkIn(root, hrefs) ?? root;
		if (given !== now) giveFocus(given);
	};
	const observer = new MutationObserver(focus);
	const elsewhere = (event: FocusEvent) => {
		if (event.target !== given) stop();
	};
	const stop = () => {
		observer.disconnect();
		clearTimeout(timer);
		removeEventListener('pointerdown', stop, true);
		removeEventListener('keydown', stop, true);
		removeEventListener('focusin', elsewhere, true);
	};
	focus();
	observer.observe(root, { childList: true, subtree: true });
	const timer = setTimeout(stop, WAIT_FOR_LIST_MS);
	addEventListener('pointerdown', stop, true);
	addEventListener('keydown', stop, true);
	addEventListener('focusin', elsewhere, true);
}

export function refocusWhenLost(
	root: HTMLElement,
	find: () => HTMLElement | null | undefined
): void {
	const lost = () => {
		const now = document.activeElement;
		return !now || now === document.body || !now.isConnected;
	};
	const focus = () => {
		if (!lost()) return;
		const target = find() ?? root.querySelector<HTMLElement>('[data-list-stop]');
		if (target?.isConnected) giveFocus(target);
	};
	const observer = new MutationObserver(focus);
	const stop = () => {
		observer.disconnect();
		clearTimeout(timer);
		removeEventListener('pointerdown', stop, true);
		removeEventListener('keydown', stop, true);
	};
	observer.observe(root, { childList: true, subtree: true });
	const timer = setTimeout(stop, WAIT_FOR_LIST_MS);
	addEventListener('pointerdown', stop, true);
	addEventListener('keydown', stop, true);
	focus();
}

export function refocusPageWhenLost(find?: () => HTMLElement | null | undefined): void {
	refocusWhenLost(document.body, () => find?.() ?? pageRegion());
}
