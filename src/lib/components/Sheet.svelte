<!--
	A sheet that slides up from the bottom over a dimmed page.
	Open it with openSheet(name) from #lib/navigation/navigation.js and render it while
	openSheetName() === name. Back, a tap on the dimmed page, or dragging the sheet down
	closes it.

	PROTOTYPE (issue #12): drag to close. The sheet takes every touch gesture itself
	(touch-action: none), so a downward drag no longer reaches the page and triggers the
	browser's pull-to-refresh. A list inside that should scroll sets data-scroll.

	`expandable` (M3 bottom sheets: "the initial vertical position of modal bottom sheets is
	capped at 50% of the screen height"): the sheet opens at half the height you can see.
	Drag it up, tap the handle (or Enter on it), or focus a field in it to expand it to full
	height. Drag down to go back to half, or from half to close. The handle toggles the two
	heights. Content lays out in a column: give the part that scrolls flex: 1 and data-scroll.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { closeSheet } from '#lib/navigation/navigation.js';

	let {
		label,
		expandable = false,
		children
	}: { label: string; expandable?: boolean; children: Snippet } = $props();

	let dy = $state(0);
	/** Expandable only: at full height (else half). */
	let full = $state(false);
	/** Expandable only: the height in px while a drag sizes the sheet. */
	let live = $state<number | null>(null);
	let el = $state<HTMLElement>();

	const seen = () => window.visualViewport?.height ?? window.innerHeight;

	function shut() {
		settling = true;
		live = null;
		dy = window.innerHeight;
		setTimeout(() => void closeSheet(), 160);
	}

	/** Drag in an expandable sheet: the sheet grows and shrinks with the finger. */
	function resize(e: PointerEvent) {
		const y0 = e.clientY;
		const t0 = performance.now();
		const h0 = el?.getBoundingClientRect().height ?? 0;
		const max = seen() - 24;
		const half = seen() / 2;
		const wasFull = full;
		moved = false;
		settling = false;

		const move = (ev: PointerEvent) => {
			const d = ev.clientY - y0;
			if (Math.abs(d) > 6) moved = true;
			if (moved) live = Math.max(0, Math.min(max, h0 - d));
		};
		const up = (ev: PointerEvent) => {
			window.removeEventListener('pointermove', move);
			window.removeEventListener('pointerup', up);
			window.removeEventListener('pointercancel', up);
			if (!moved || live === null) return;
			const speed = (ev.clientY - y0) / Math.max(1, performance.now() - t0);
			const h = live;
			settling = true;
			if (speed < -0.5) full = true;
			else if (speed > 0.6) {
				if (wasFull && h > half * 0.6) full = false;
				else return shut();
			} else if (h < half * 0.6) return shut();
			else full = h > (half + max) / 2;
			live = null;
		};
		window.addEventListener('pointermove', move);
		window.addEventListener('pointerup', up);
		window.addEventListener('pointercancel', up);
	}

	function handle() {
		if (!expandable) return void closeSheet();
		settling = true;
		full = !full;
	}

	function focused(e: FocusEvent) {
		if (!expandable || full) return;
		if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
			settling = true;
			full = true;
		}
	}
	let settling = $state(false);
	let moved = false;

	function down(e: PointerEvent) {
		if (e.button !== 0) return;
		if ((e.target as HTMLElement).closest('[data-scroll]')) return;
		if (expandable) return resize(e);
		const y0 = e.clientY;
		const t0 = performance.now();
		moved = false;
		settling = false;

		const move = (ev: PointerEvent) => {
			const d = Math.max(0, ev.clientY - y0);
			if (d > 6) moved = true;
			if (moved) dy = d;
		};
		const up = (ev: PointerEvent) => {
			window.removeEventListener('pointermove', move);
			window.removeEventListener('pointerup', up);
			window.removeEventListener('pointercancel', up);
			if (!moved) return;
			const speed = (ev.clientY - y0) / Math.max(1, performance.now() - t0);
			settling = true;
			if (dy > 100 || speed > 0.6) {
				dy = window.innerHeight;
				setTimeout(() => void closeSheet(), 160);
			} else dy = 0;
		};
		window.addEventListener('pointermove', move);
		window.addEventListener('pointerup', up);
		window.addEventListener('pointercancel', up);
	}

	/** A drag ends with a click on whatever was under the finger: ignore that one. */
	function click(e: MouseEvent) {
		if (moved) {
			e.stopPropagation();
			e.preventDefault();
			moved = false;
		}
	}
</script>

<button class="scrim" aria-label="Close" tabindex="-1" onclick={() => closeSheet()}></button>
<div
	class="sheet"
	class:settling
	class:expandable
	class:full
	bind:this={el}
	role="dialog"
	aria-modal="true"
	aria-label={label}
	tabindex="-1"
	style:transform={dy ? `translateY(${dy}px)` : undefined}
	style:height={live !== null ? `${live}px` : undefined}
	onpointerdown={down}
	onfocusin={focused}
	ontransitionend={() => (settling = false)}
	onclickcapture={click}
>
	<button
		class="grab"
		aria-label={expandable ? (full ? `Collapse ${label}` : `Expand ${label}`) : `Close ${label}`}
		aria-expanded={expandable ? full : undefined}
		onclick={handle}
	></button>
	{@render children()}
</div>

<style>
	.scrim {
		position: fixed;
		inset: 0;
		background: #000a;
		animation: fade 0.15s;
		z-index: 10;
		touch-action: none;
	}
	/* Sits on top of the keyboard or a bottom toolbar (--vv-bottom, from #lib/viewport) and is
	   never taller than the part of the screen you can see: if the content is taller (a
	   keyboard is open), the sheet scrolls. */
	.sheet {
		position: fixed;
		left: 0;
		right: 0;
		bottom: var(--vv-bottom, 0px);
		max-height: calc(var(--vv-height, 100dvh) - 24px);
		overflow-y: auto;
		z-index: 11;
		background: var(--raised);
		border-top: 1px solid var(--line);
		border-radius: 12px 12px 0 0;
		padding: 10px 20px calc(24px + env(safe-area-inset-bottom, 0px));
		animation: up 0.18s ease-out;
		touch-action: none;
		overscroll-behavior: contain;
	}
	/* While a field has focus the keyboard is open and the sheet may need to scroll. */
	.sheet:focus-within {
		touch-action: pan-y;
	}
	.sheet.settling {
		transition:
			transform 0.16s ease-out,
			height 0.2s ease-out;
	}
	/* Half the height you can see, or all of it but a strip of page at the top. */
	.sheet.expandable {
		display: flex;
		flex-direction: column;
		height: calc(var(--vv-height, 100dvh) * 0.5);
		overflow: hidden;
		padding-bottom: env(safe-area-inset-bottom, 0px);
	}
	.sheet.expandable.full {
		height: calc(var(--vv-height, 100dvh) - 24px);
	}
	.sheet.expandable:focus-within {
		touch-action: none;
	}
	.sheet.expandable > :global(*) {
		flex: none;
	}
	.sheet.expandable > :global([data-scroll]) {
		flex: 1;
		min-height: 0;
	}
	.sheet :global([data-scroll]) {
		touch-action: pan-y;
		overscroll-behavior: contain;
	}
	/* The drag handle: 40 × 4px to see, 48px tall to tap. A tap closes the sheet. */
	.grab {
		display: block;
		flex: none;
		width: 64px;
		height: 24px;
		margin: -10px auto 2px;
		position: relative;
	}
	.grab::after {
		content: '';
		position: absolute;
		left: 12px;
		right: 12px;
		top: 10px;
		height: 4px;
		border-radius: 2px;
		background: var(--dim);
	}
	.grab::before {
		content: '';
		position: absolute;
		inset: -12px 0;
	}
	.grab:focus-visible {
		outline: 2px solid var(--accent);
		border-radius: var(--radius);
	}
	@keyframes up {
		from {
			transform: translateY(100%);
		}
	}
	@keyframes fade {
		from {
			opacity: 0;
		}
	}
</style>
