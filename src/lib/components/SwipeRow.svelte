<script lang="ts" module>
	let closeOpen: (() => void) | undefined;
</script>

<script lang="ts">
	import { onDestroy, tick, type Snippet } from 'svelte';
	import { DECIDE_AFTER, direction, fullSwipeAt, settle } from '#lib/swipe/swipe.js';
	import type { Icon as IconPath } from '#lib/navigation/destinations.js';
	import Icon from './Icon.svelte';
	import { LONG_PRESS_MS } from './long-press.js';
	import { motionMs } from './motion.js';

	let {
		label,
		name,
		icon,
		danger = false,
		run,
		class: className = '',
		children
	}: {
		label: string;
		name: string;
		icon: IconPath;
		danger?: boolean;
		run: () => Promise<boolean>;
		class?: string;
		children: Snippet;
	} = $props();

	const OPEN = 88;

	let row = $state<HTMLElement>();
	let frontBox = $state<HTMLElement>();
	let offset = $state(0);
	let dragging = $state(false);
	let open = $state(false);
	let start:
		| { x: number; y: number; from: number; pointer: number; at: number; onAction: boolean }
		| undefined;
	let way: 'sideways' | 'scroll' | undefined;
	let trail: { offset: number; at: number }[] = [];
	const FLING_WINDOW_MS = 100;
	let swallowClick = false;

	const width = () => row?.clientWidth ?? 0;
	const armed = $derived(offset >= fullSwipeAt(width(), OPEN));

	$effect(() => {
		if (armed) navigator.vibrate?.(10);
	});

	let stopWatching: (() => void) | undefined;

	function close() {
		offset = 0;
		open = false;
		stopWatching?.();
		if (closeOpen === close) closeOpen = undefined;
	}

	function watchOutside() {
		stopWatching?.();
		let from: { x: number; y: number } | undefined;
		const forget = () => {
			removeEventListener('click', swallow, true);
			removeEventListener('pointermove', moved, true);
			removeEventListener('pointerdown', forget, true);
		};
		const swallow = (event: Event) => {
			event.preventDefault();
			event.stopPropagation();
			forget();
		};
		const moved = (event: PointerEvent) => {
			if (from && Math.hypot(event.clientX - from.x, event.clientY - from.y) >= DECIDE_AFTER)
				forget();
		};
		const press = (event: PointerEvent) => {
			forget();
			if (row?.contains(event.target as Node)) return;
			from = { x: event.clientX, y: event.clientY };
			addEventListener('click', swallow, true);
			addEventListener('pointermove', moved, true);
			addEventListener('pointerdown', forget, true);
			close();
		};
		const scrolled = () => close();
		addEventListener('pointerdown', press, true);
		addEventListener('scroll', scrolled, { capture: true, passive: true });
		stopWatching = () => {
			removeEventListener('pointerdown', press, true);
			removeEventListener('scroll', scrolled, true);
			stopWatching = undefined;
		};
	}

	function opened() {
		if (closeOpen !== close) closeOpen?.();
		closeOpen = close;
		offset = OPEN;
		open = true;
		watchOutside();
	}

	onDestroy(() => {
		stopWatching?.();
		if (closeOpen === close) closeOpen = undefined;
		else closeOpen?.();
	});

	async function slidOff() {
		await tick();
		const animations = frontBox?.getAnimations() ?? [];
		await Promise.all(animations.map((slide) => slide.finished.catch(() => {})));
	}

	async function act() {
		offset = width();
		open = false;
		await slidOff();
		if (!(await run())) close();
		else setTimeout(() => row?.isConnected && close(), motionMs('--motion-spatial-fast'));
	}

	function down(event: PointerEvent) {
		if (event.button !== 0) return;
		swallowClick = false;
		start = {
			x: event.clientX,
			y: event.clientY,
			from: offset,
			pointer: event.pointerId,
			at: event.timeStamp,
			onAction: !frontBox?.contains(event.target as Node)
		};
		way = undefined;
		trail = [];
	}

	function move(event: PointerEvent) {
		if (!start || event.pointerId !== start.pointer) return;
		const dx = event.clientX - start.x;
		way ??= direction(dx, event.clientY - start.y);
		if (way !== 'sideways') return;
		if (!dragging) {
			dragging = true;
			(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
		}
		offset = Math.min(width(), Math.max(0, start.from - dx));
		trail = [
			...trail.filter((point) => event.timeStamp - point.at <= FLING_WINDOW_MS),
			{ offset, at: event.timeStamp }
		];
	}

	function velocity(now: number) {
		const first = trail.find((point) => now - point.at <= FLING_WINDOW_MS);
		trail = [];
		if (!first || now <= first.at) return 0;
		return (offset - first.offset) / (now - first.at);
	}

	function up(event: PointerEvent) {
		if (!start) return;
		const wasOpen = start.from > 0;
		const held = event.timeStamp - start.at >= LONG_PRESS_MS;
		const onAction = start.onAction;
		start = undefined;
		if (!dragging) {
			if (onAction) return;
			if (held) swallowClick = true;
			if (wasOpen) {
				swallowClick = true;
				close();
			}
			return;
		}
		dragging = false;
		swallowClick = true;
		const end = settle(offset, width(), OPEN, velocity(event.timeStamp));
		if (end === 'full') void act();
		else if (end === 'open') opened();
		else close();
	}

	function click(event: MouseEvent) {
		if (!swallowClick) return;
		swallowClick = false;
		event.preventDefault();
		event.stopPropagation();
	}
</script>

<div
	class="swipe {className}"
	bind:this={row}
	onpointerdown={down}
	onpointermove={move}
	onpointerup={up}
	onclickcapture={click}
	onpointercancel={() => {
		start = undefined;
		if (dragging) {
			dragging = false;
			if (open) opened();
			else close();
		}
	}}
	role="presentation"
>
	<div
		class="behind"
		class:danger
		class:armed
		class:idle={offset === 0 && !dragging}
		style:width="{Math.max(offset, OPEN)}px"
	>
		<button
			tabindex={open ? 0 : -1}
			aria-hidden={!open}
			aria-label="{label} {name}"
			onclick={() => void act()}
			style:width="{OPEN}px"
		>
			<Icon {icon} />
			<span>{label}</span>
		</button>
	</div>
	<div
		class="front"
		class:dragging
		bind:this={frontBox}
		style:transform={offset ? `translateX(${-offset}px)` : undefined}
		role="presentation"
	>
		{@render children()}
	</div>
</div>

<style>
	.swipe {
		position: relative;
		overflow: hidden;
	}
	.swipe :global(:focus-visible) {
		outline-offset: -2px;
	}
	.behind {
		--tone: var(--accent);
		--tone-ink: var(--accent-ink);
		position: absolute;
		top: 0;
		right: 0;
		bottom: 0;
		display: flex;
		justify-content: flex-end;
		background: color-mix(in srgb, var(--tone) 30%, var(--bg));
		color: var(--ink);
		touch-action: pan-y;
		transition:
			background-color var(--motion-effects-fast-duration) var(--motion-effects-fast),
			color var(--motion-effects-fast-duration) var(--motion-effects-fast),
			visibility 0s;
	}
	.behind.idle {
		visibility: hidden;
		transition-property: background-color, color, visibility;
		transition-delay: 0s, 0s, var(--motion-spatial-fast);
	}
	.behind.danger {
		--tone: var(--danger);
		--tone-ink: var(--bg);
	}
	.behind.armed {
		background: var(--tone);
		color: var(--tone-ink);
	}
	.behind button {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2px;
		height: 100%;
		color: inherit;
		font-size: 12px;
		font-weight: 500;
	}
	.behind :global(svg) {
		transition: transform var(--motion-spatial-fast) var(--motion-spatial);
	}
	.armed :global(svg) {
		transform: scale(1.25);
	}
	.front {
		position: relative;
		background: var(--bg);
		touch-action: pan-y;
		transition: transform var(--motion-spatial-fast) var(--motion-spatial);
	}
	.front.dragging {
		transition: none;
	}
	.front.dragging :global(.state-layer) {
		background: none;
	}
	@media (prefers-reduced-motion: reduce) {
		.front,
		.behind :global(svg) {
			transition: none;
		}
		.behind {
			transition-duration: var(--motion-reduced-duration), var(--motion-reduced-duration), 0s;
			transition-timing-function: linear;
		}
		.behind.idle {
			transition-delay: 0s;
		}
	}
</style>
