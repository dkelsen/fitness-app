import { slide } from 'svelte/transition';

export function motionMs(token: `--motion-${string}`): number {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
	const value = getComputedStyle(document.documentElement)
		.getPropertyValue(reduced ? '--motion-reduced-duration' : token)
		.trim();
	const ms = parseFloat(value);
	if (Number.isNaN(ms)) return 0;
	return value.endsWith('ms') ? ms : ms * 1000;
}

function bezier(x1: number, y1: number, x2: number, y2: number): (t: number) => number {
	const at = (a: number, b: number, s: number) =>
		3 * a * s * (1 - s) ** 2 + 3 * b * s ** 2 * (1 - s) + s ** 3;
	return (t) => {
		let low = 0;
		let high = 1;
		for (let step = 0; step < 30; step++) {
			const middle = (low + high) / 2;
			if (at(x1, x2, middle) < t) low = middle;
			else high = middle;
		}
		return at(y1, y2, (low + high) / 2);
	};
}

export function curveOf(token: `--motion-${string}`): (t: number) => number {
	const value = getComputedStyle(document.documentElement).getPropertyValue(token);
	const points = value.match(/-?[\d.]+/g)?.map(Number);
	return points?.length === 4 ? bezier(points[0], points[1], points[2], points[3]) : (t) => t;
}

export interface Motion {
	duration: number;
	easing: (t: number) => number;
	css: (shown: number) => string;
}

export interface ExitOptions {
	style?: (shown: number) => string;
	skip?: () => boolean;
	guard?: boolean;
}

const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_SLOP = 40;

let lastPress: { x: number; y: number } | undefined;

if (typeof window !== 'undefined') {
	const press = ({ clientX, clientY }: PointerEvent) => (lastPress = { x: clientX, y: clientY });
	addEventListener('pointerdown', press, true);
	addEventListener('keydown', () => (lastPress = undefined), true);
}

export function guardSecondTap(): () => void {
	if (!lastPress) return () => {};
	const { x, y } = lastPress;
	const size = `${2 * DOUBLE_TAP_SLOP}px`;
	const place = `left: ${x - DOUBLE_TAP_SLOP}px; top: ${y - DOUBLE_TAP_SLOP}px;`;
	return guardTaps(DOUBLE_TAP_MS, `${place} width: ${size}; height: ${size};`);
}

function guardTaps(ms: number, area = 'inset: 0;'): () => void {
	const guard = document.createElement('div');
	guard.setAttribute('aria-hidden', 'true');
	guard.style.cssText = `position: fixed; ${area} z-index: 2147483647; touch-action: none;`;
	guard.addEventListener('mousedown', (event) => event.preventDefault());
	document.body.append(guard);
	const timer = setTimeout(() => guard.remove(), ms);
	return () => {
		clearTimeout(timer);
		guard.remove();
	};
}

const leaving = new WeakSet<Element>();

export function isLeaving(element: HTMLElement): boolean {
	return leaving.has(element) && element.inert;
}

export function exit(
	node: HTMLElement,
	{ style = (shown) => `opacity: ${shown}`, skip = () => false, guard = false }: ExitOptions = {}
): Motion {
	node.inert = true;
	leaving.add(node);
	if (skip()) return { duration: 0, easing: (t) => t, css: () => '' };
	const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
	const duration = motionMs('--motion-exit-duration');
	if (guard && duration > 0) guardTaps(duration + DOUBLE_TAP_MS);
	const look = reduced ? (shown: number) => `opacity: ${shown}` : style;
	return {
		duration,
		easing: reduced ? (t) => t : curveOf('--motion-exit'),
		css: (shown) => (skip() ? 'opacity: 0' : look(shown))
	};
}

export interface EnterOptions {
	style: (shown: number) => string;
	duration?: `--motion-${string}`;
	curve?: `--motion-${string}`;
}

export function enter({
	style,
	duration = '--motion-spatial-fast',
	curve = '--motion-spatial'
}: EnterOptions): Motion {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
	return {
		duration: motionMs(duration),
		easing: reduced ? (t) => t : curveOf(curve),
		css: reduced ? (shown) => `opacity: ${shown}` : style
	};
}

export function roundedWindow(
	{ left, top, right, bottom, width, height }: DOMRect,
	radius: number
): Keyframe {
	const bar = (x: number, y: number) => ({
		image: 'linear-gradient(black, black)',
		position: `${left + x}px ${top + y}px`,
		size: `${width - 2 * x}px ${height - 2 * y}px`
	});
	const cornerCircle = (x: number, y: number) => ({
		image: 'radial-gradient(closest-side, black 100%, transparent)',
		position: `${x}px ${y}px`,
		size: `${2 * radius}px ${2 * radius}px`
	});
	const layers = [
		bar(radius, 0),
		bar(0, radius),
		cornerCircle(left, top),
		cornerCircle(right - 2 * radius, top),
		cornerCircle(left, bottom - 2 * radius),
		cornerCircle(right - 2 * radius, bottom - 2 * radius)
	];
	return {
		maskImage: layers.map(({ image }) => image).join(', '),
		maskPosition: layers.map(({ position }) => position).join(', '),
		maskSize: layers.map(({ size }) => size).join(', '),
		maskRepeat: 'no-repeat'
	};
}

export function collapse(node: HTMLElement, { when = () => true }: { when?: () => boolean } = {}) {
	if (!when()) return { duration: 0 };
	if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
		return {
			duration: motionMs('--motion-reduced-duration'),
			css: (shown: number) => `opacity: ${shown}`
		};
	}
	return slide(node, {
		duration: motionMs('--motion-spatial-fast'),
		easing: curveOf('--motion-spatial')
	});
}
