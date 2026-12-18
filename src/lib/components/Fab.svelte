<!--
	The FAB (floating action button): the screen's one main create action, a "+" at the lower
	right, just above the navigation bar. It stays in place when the page scrolls. Give it an
	`aria-label` that names the action ("Add Exercise"). `onclick` gets the button, so the
	surface it opens can grow out of it (a container transform, see FullScreenDialog's
	`from`). Render it only when the action is available: never disabled (fab-and-add.md).
	The snackbar sits above it (`data-fab`).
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
</script>

<button
	class="fab"
	aria-label={label}
	data-fab
	bind:this={button}
	onclick={() => button && onclick(button)}
>
	<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
		<path d="M12 5v14M5 12h14" />
	</svg>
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
		width: 56px;
		height: 56px;
		border-radius: 16px;
		background: var(--accent);
		color: var(--accent-ink);
	}
	.fab:active {
		filter: brightness(0.9);
	}
	svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
	}
</style>
