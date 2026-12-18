<!--
	The FAB (floating action button): the screen's one main create action, a "+" at the lower
	right, just above the navigation bar. It is the 56px FAB: the Owner chose it over M3's
	recommended 80px medium FAB (an App rule in DESIGN.md). It stays in place when the page scrolls, and
	when a snackbar shows (the snackbar sits above it, `data-fab`). Give it a `label` that
	names the action ("Add Exercise"): screen readers read it, and a tooltip shows it on
	hover and on keyboard focus (fab-and-add.md rule 4). `onclick` gets the button, so the
	surface it opens can grow out of it (a container transform, see FullScreenDialog's
	`from`). Render it only when the action is available: never disabled.
-->
<script lang="ts">
	let {
		label,
		onclick
	}: {
		/** What the button does, for screen readers. */
		label: string;
		onclick: (button: HTMLButtonElement) => void;
	} = $props();

	let button = $state<HTMLButtonElement>();
	let tip = $state(false);
	let hide: ReturnType<typeof setTimeout> | undefined;

	/** Shows the tooltip; `later` hides it 1.5s after the pointer or focus leaves (tooltips.md rule 4). */
	function show() {
		clearTimeout(hide);
		tip = true;
	}
	function later() {
		clearTimeout(hide);
		hide = setTimeout(() => (tip = false), 1500);
	}
</script>

<button
	class="fab"
	aria-label={label}
	data-fab
	bind:this={button}
	onclick={() => button && onclick(button)}
	onpointerenter={(event) => event.pointerType === 'mouse' && show()}
	onpointerleave={later}
	onfocus={() => button?.matches(':focus-visible') && show()}
	onblur={later}
	onkeydown={(event) => event.key === 'Escape' && tip && (tip = false)}
>
	<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
		<path d="M12 5v14M5 12h14" />
	</svg>
	{#if tip}
		<!-- The accessible name is aria-label; the tooltip is for the eye only. -->
		<span class="tip" aria-hidden="true" data-testid="fab-tooltip">{label}</span>
	{/if}
</button>

<style>
	.fab {
		position: fixed;
		right: calc(16px + var(--safe-right));
		bottom: calc(var(--nav-height) + 16px);
		z-index: 3;
		display: flex;
		align-items: center;
		justify-content: center;
		/* M3 FAB: 56px container, 16px corners, 24px icon. */
		width: 56px;
		height: 56px;
		border-radius: 16px;
		background: var(--accent);
		color: var(--accent-ink);
	}
	.fab:active {
		filter: brightness(0.9);
	}
	/* A plain tooltip, 4px above the FAB (tooltips.md rule 5), in the inverse colours. */
	.tip {
		position: absolute;
		bottom: calc(100% + 4px);
		right: 0;
		padding: 4px 8px;
		min-height: 24px;
		border-radius: 4px;
		background: var(--ink);
		color: var(--bg);
		font-size: 12px;
		line-height: 16px;
		white-space: nowrap;
		pointer-events: none;
		animation: fade var(--motion-effects-fast-duration) var(--motion-effects-fast);
	}
	@keyframes fade {
		from {
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.tip {
			animation: fade var(--motion-reduced-duration) linear;
		}
	}
	svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
	}
</style>
