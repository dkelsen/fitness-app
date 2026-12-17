<!--
	PROTOTYPE (issue #12): a list row you swipe left to show Delete, like iOS and Android
	lists. A tap opens it (ontap); a tap while any row is swiped open only closes that one.
	Vertical moves scroll the page as usual.
	Full swipe (M3 lists: "A full swipe triggers this action"): drag past FULL of the row's
	width and the last (end-most) action fills the area behind the row; let go there and
	the row slides off and `onfull` runs (Delete by default). Back under it, it only opens.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		id,
		open = $bindable(),
		ontap,
		ondelete = () => {},
		onfull,
		actions,
		width = 88,
		trailing,
		children
	}: {
		id: string;
		/** The id of the row swiped open, if any; shared by the rows of one list. */
		open: string | null;
		ontap: () => void;
		ondelete?: () => void;
		/** The primary action, done on a full swipe. Defaults to ondelete. */
		onfull?: () => void;
		/** Buttons shown behind the row; each gets the `act` class for the look. */
		actions?: Snippet;
		width?: number;
		/** Buttons at the end of the row, such as ⋮. They move with it but are not the tap. */
		trailing?: Snippet;
		children: Snippet;
	} = $props();

	/** Share of the row's width past which a swipe is a full swipe. */
	const FULL = 0.6;
	const WIDTH = $derived(width);
	let offset = $state(0);
	let swiping = $state(false);
	/** Past the full-swipe point: letting go now does the primary action. */
	let armed = $state(false);
	/** The row slid off after a full swipe; holds it there until the action has run. */
	let gone = $state(0);
	let row = $state<HTMLElement>();
	/** Set when a pointer gesture was a swipe or a scroll, so its click is not a tap. */
	let moved = false;
	const shown = $derived(gone || (swiping ? offset : open === id ? -WIDTH : 0));

	function down(e: PointerEvent) {
		if (e.button !== 0) return;
		const x0 = e.clientX;
		const y0 = e.clientY;
		const base = open === id ? -WIDTH : 0;
		const rowWidth = row?.clientWidth ?? 360;
		// Never closer than 48px past the open position, so opening is never a full swipe.
		const full = Math.max(rowWidth * FULL, WIDTH + 48);
		let mode: 'tap' | 'swipe' | 'scroll' = 'tap';
		moved = false;

		const move = (ev: PointerEvent) => {
			const dx = ev.clientX - x0;
			const dy = ev.clientY - y0;
			if (mode === 'tap') {
				if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
					mode = 'swipe';
					swiping = true;
				} else if (Math.abs(dy) > 8) mode = 'scroll';
			}
			if (mode === 'swipe') {
				offset = Math.max(-rowWidth, Math.min(0, base + dx));
				const now = -offset > full;
				if (now !== armed) navigator.vibrate?.(10);
				armed = now;
			}
		};
		const finish = (cancelled: boolean) => {
			window.removeEventListener('pointermove', move);
			window.removeEventListener('pointerup', up);
			window.removeEventListener('pointercancel', cancel);
			if (mode !== 'tap' || cancelled) moved = true;
			if (mode === 'swipe') {
				if (armed && !cancelled) {
					// Slide off, then act. The list removes or keeps the row; either way reset.
					gone = -rowWidth;
					if (open === id) open = null;
					setTimeout(() => {
						(onfull ?? ondelete)();
						gone = 0;
						armed = false;
					}, 180);
				} else {
					armed = false;
					open = offset < -WIDTH / 2 ? id : open === id ? null : open;
				}
				swiping = false;
			}
		};
		const up = () => finish(false);
		const cancel = () => finish(true);
		window.addEventListener('pointermove', move);
		window.addEventListener('pointerup', up);
		window.addEventListener('pointercancel', cancel);
	}

	function click() {
		if (moved) return;
		if (open) open = null;
		else ontap();
	}
</script>

<div class="swipe" data-row bind:this={row}>
	<div class="behind" class:armed={armed || !!gone} style:width="{Math.max(WIDTH, -shown)}px">
		{#if actions}
			{@render actions()}
		{:else}
			<button class="act del" tabindex={open === id ? 0 : -1} onclick={ondelete}>Delete</button>
		{/if}
	</div>
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="front"
		class:anim={!swiping}
		style:transform="translateX({shown}px)"
		onpointerdown={down}
	>
		<div
			class="tap"
			role="button"
			tabindex="0"
			onclick={click}
			onkeydown={(e) => e.key === 'Enter' && ontap()}
		>
			{@render children()}
		</div>
		{#if trailing}{@render trailing()}{/if}
	</div>
</div>

<style>
	.swipe {
		position: relative;
		overflow: hidden;
	}
	.behind {
		position: absolute;
		top: 0;
		right: 0;
		bottom: 0;
		display: flex;
	}
	.behind :global(.act) {
		flex: 1;
		background: var(--raised);
		color: var(--ink);
		font-weight: 600;
	}
	.behind :global(.act.del) {
		background: var(--danger);
	}
	/* Past the full-swipe point the end-most action takes the whole area, its label at the
	   row's edge, so you see what letting go will do. */
	.behind :global(.act) {
		transition:
			flex-grow 0.15s ease-out,
			font-size 0.15s ease-out;
	}
	.behind.armed :global(.act:not(:last-child)) {
		flex: 0 0 0;
		padding: 0;
		overflow: hidden;
		font-size: 0;
	}
	.behind.armed :global(.act:last-child) {
		text-align: left;
		padding-left: 24px;
		font-size: 17px;
	}
	.front {
		display: flex;
		align-items: center;
		position: relative;
		background: var(--bg);
		touch-action: pan-y;
		user-select: none;
		cursor: pointer;
	}
	.tap {
		flex: 1;
		min-width: 0;
	}
	.front.anim {
		transition: transform 0.18s ease-out;
	}
</style>
