const WINDOW_MS = 400;
const NEAR_PX = 48;

interface Tap {
	x: number;
	y: number;
	time: number;
	control: Element;
	meaning: string;
	moved: boolean;
}

let last: Tap | undefined;

export function screenMoved(): void {
	if (last) last.moved = true;
}

const oneControl = (first: Element, second: Element) =>
	first === second || (first instanceof HTMLLabelElement && first.control === second);

function guard(event: MouseEvent): void {
	if (!event.detail) return;
	const target = event.target as Element;
	const control = target.closest('button, a, input, textarea, label') ?? target;
	const meaning = control.getAttribute('aria-label') ?? control.textContent?.trim() ?? '';
	const { clientX: x, clientY: y, timeStamp: time } = event;
	const hurried =
		!!last?.moved && time - last.time < WINDOW_MS && Math.hypot(x - last.x, y - last.y) < NEAR_PX;
	if (hurried) {
		if (
			oneControl(last!.control, control) &&
			(control !== last!.control || meaning === last!.meaning)
		)
			return;
		event.preventDefault();
		event.stopImmediatePropagation();
	} else if (event.type === 'click') {
		last = { x, y, time, control, meaning, moved: false };
	}
}

if (typeof window !== 'undefined') {
	addEventListener('mousedown', guard, true);
	addEventListener('click', guard, true);
}

export function bringIntoView(
	element: Element | null | undefined,
	smooth = true,
	block: ScrollLogicalPosition = 'nearest'
): void {
	const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
	element?.scrollIntoView({ block, behavior: smooth && !still ? 'smooth' : 'instant' });
}

export function trackKeyboard(): () => void {
	const viewport = window.visualViewport;
	const measure = () => {
		const covered = innerHeight - viewport!.height - viewport!.offsetTop;
		document.documentElement.style.setProperty('--keyboard', `${Math.max(0, covered)}px`);
	};
	measure();
	viewport?.addEventListener('resize', measure);
	viewport?.addEventListener('scroll', measure);
	return () => {
		viewport?.removeEventListener('resize', measure);
		viewport?.removeEventListener('scroll', measure);
	};
}
