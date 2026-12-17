<!--
	A list row with one swipe action (list-swipe-and-item-menu.md). Swipe the row from right
	to left to show the action behind it: its icon and label on a colored area, `danger` red
	for Delete. Let go past half the action's width and the row stays open; a tap on the row
	then closes it. Swipe on past the full-swipe point (60% of the row, or 48px past the open
	position) and the area fills and the phone ticks; let go there and the action happens.
	A swipe that starts up or down scrolls the list and never moves the row. Put the same
	action in the row's ⋮ menu: a swipe has no keyboard or screen-reader way in.
-->
<script lang="ts" module>
	/** Closes the row that is open now, so only one row is open at a time. */
	let closeOpen: (() => void) | undefined;
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import { direction, fullSwipeAt, settle } from '#lib/swipe/swipe.js';

	let {
		label,
		icon,
		danger = false,
		run,
		class: className = '',
		children
	}: {
		label: string;
		/** A 24px icon path, drawn with a 2px stroke. */
		icon: string;
		danger?: boolean;
		/** Does the action; true when it happened (the row then leaves the list). */
		run: () => Promise<boolean>;
		class?: string;
		children: Snippet;
	} = $props();

	/** The width (px) of the action area when the row is open. */
	const OPEN = 88;

	let row = $state<HTMLElement>();
	/** How far (px) the row is moved to the left. */
	let offset = $state(0);
	let dragging = $state(false);
	let open = $state(false);
	let start: { x: number; y: number; from: number; pointer: number } | undefined;
	let way: 'sideways' | 'scroll' | undefined;
	/** A swipe ended on this press, so the click that follows must not open the row. */
	let swallowClick = false;

	const width = () => row?.clientWidth ?? 0;
	const armed = $derived(offset >= fullSwipeAt(width(), OPEN));

	// A tick when the finger crosses the full-swipe point, on phones that can.
	$effect(() => {
		if (armed) navigator.vibrate?.(10);
	});

	function close() {
		offset = 0;
		open = false;
		if (closeOpen === close) closeOpen = undefined;
	}

	function opened() {
		if (closeOpen !== close) closeOpen?.();
		closeOpen = close;
		offset = OPEN;
		open = true;
	}

	async function act() {
		offset = width();
		open = false;
		if (!(await run())) close();
		// A row that stays in the list (a search result, say) comes back.
		else setTimeout(close, 250);
	}

	function down(event: PointerEvent) {
		if (event.button !== 0) return;
		start = { x: event.clientX, y: event.clientY, from: offset, pointer: event.pointerId };
		way = undefined;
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
	}

	function up() {
		if (!start) return;
		const wasOpen = start.from > 0;
		start = undefined;
		if (!dragging) {
			// A tap on an open row closes it and opens nothing.
			if (wasOpen) {
				swallowClick = true;
				close();
			}
			return;
		}
		dragging = false;
		swallowClick = true;
		const end = settle(offset, width(), OPEN);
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

<div class="swipe {className}" bind:this={row}>
	<div class="behind" class:danger class:armed style:width="{Math.max(offset, OPEN)}px">
		<button
			tabindex={open ? 0 : -1}
			aria-hidden={!open}
			onclick={() => void act()}
			style:width="{OPEN}px"
		>
			<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d={icon} /></svg>
			<span>{label}</span>
		</button>
	</div>
	<!-- No transform at rest: a transform would trap the ⋮ menu (position: fixed) in the row. -->
	<div
		class="front"
		class:dragging
		style:transform={offset ? `translateX(${-offset}px)` : undefined}
		onpointerdown={down}
		onpointermove={move}
		onpointerup={up}
		onpointercancel={() => {
			start = undefined;
			if (dragging) {
				dragging = false;
				if (open) opened();
				else close();
			}
		}}
		onclickcapture={click}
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
	.behind {
		/* The action's color, faint until the full-swipe point, then full. */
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
		transition:
			background-color 0.15s,
			color 0.15s;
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
		font-weight: 600;
	}
	.behind svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
		transition: transform 0.15s;
	}
	.armed svg {
		transform: scale(1.25);
	}
	.front {
		position: relative;
		background: var(--bg);
		touch-action: pan-y;
		transition: transform 0.2s cubic-bezier(0.2, 0, 0, 1);
	}
	.front.dragging {
		transition: none;
	}
</style>
