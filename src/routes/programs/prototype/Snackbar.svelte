<!--
	PROTOTYPE (issue #12): the snackbar, from snackbar.svelte.ts. It sits above the BottomBar,
	is read out politely, and closes on Undo, on ✕, on a sideways swipe, or on Esc.
-->
<script lang="ts">
	import { hideSnack, snack } from './snackbar.svelte.js';

	let dx = $state(0);
	let dragging = $state(false);

	function down(e: PointerEvent) {
		if (e.button !== 0 || (e.target as HTMLElement).closest('button')) return;
		const x0 = e.clientX;
		dragging = true;
		const move = (ev: PointerEvent) => (dx = ev.clientX - x0);
		const up = () => {
			window.removeEventListener('pointermove', move);
			window.removeEventListener('pointerup', up);
			window.removeEventListener('pointercancel', up);
			dragging = false;
			if (Math.abs(dx) > 80) hideSnack();
			dx = 0;
		};
		window.addEventListener('pointermove', move);
		window.addEventListener('pointerup', up);
		window.addEventListener('pointercancel', up);
	}

	function undo() {
		const action = snack.action;
		hideSnack();
		action?.();
	}
</script>

<div class="host" aria-live="polite">
	{#if snack.text}
		{#key snack.key}
			<!-- svelte-ignore a11y_no_static_element_interactions -->
			<div
				class="snack"
				class:dragging
				style:transform={dx ? `translateX(${dx}px)` : undefined}
				style:opacity={dx ? 1 - Math.min(1, Math.abs(dx) / 200) : undefined}
				onpointerdown={down}
				onkeydown={(e) => e.key === 'Escape' && hideSnack()}
			>
				<span class="text">{snack.text}</span>
				{#if snack.action}
					<button class="act" onclick={undo}>Undo</button>
				{/if}
				<button class="x" aria-label="Dismiss" onclick={hideSnack}>✕</button>
			</div>
		{/key}
	{/if}
</div>

<style>
	/* Above the BottomBar (76px) and above any sheet. */
	.host {
		position: fixed;
		left: 12px;
		right: 12px;
		bottom: calc(88px + var(--vv-bottom, 0px));
		z-index: 30;
		pointer-events: none;
	}
	.snack {
		pointer-events: auto;
		display: flex;
		align-items: center;
		gap: 4px;
		min-height: 48px;
		padding: 0 4px 0 16px;
		background: var(--ink);
		color: var(--bg);
		border-radius: var(--radius);
		touch-action: pan-y;
		animation: in 0.15s ease-out;
		transition:
			transform 0.15s ease-out,
			opacity 0.15s;
	}
	.snack.dragging {
		transition: none;
	}
	.text {
		flex: 1;
		font-size: 14px;
		padding: 12px 0;
	}
	button {
		min-width: 48px;
		min-height: 48px;
		color: inherit;
	}
	.act {
		padding: 0 12px;
		font-weight: 700;
		color: var(--accent-ink);
	}
	.x {
		font-size: 14px;
	}
	button:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: -2px;
	}
	@keyframes in {
		from {
			opacity: 0;
			transform: translateY(8px);
		}
	}
</style>
