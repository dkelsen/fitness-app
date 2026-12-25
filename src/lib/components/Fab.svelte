<script lang="ts">
	import { dockFab } from './fab.svelte.js';
	import { actOnlyOnOwnPress } from './press-origin.js';
	import Tooltip from './Tooltip.svelte';
	import { TooltipState } from './tooltip.svelte.js';

	let {
		label,
		onclick
	}: {
		label: string;
		onclick: (button: HTMLButtonElement) => void;
	} = $props();

	let button = $state<HTMLButtonElement>();
	const tooltip = new TooltipState();
</script>

<button
	class="fab"
	aria-label={label}
	{@attach dockFab}
	{@attach actOnlyOnOwnPress}
	{@attach tooltip.anchor}
	bind:this={button}
	onclick={() => button && onclick(button)}
>
	<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
		<path d="M12 5v14M5 12h14" />
	</svg>
	<Tooltip tip={tooltip} text={label} align="end" />
</button>

<style>
	.fab {
		position: fixed;
		right: calc(var(--fab-gap) + var(--safe-right));
		bottom: calc(var(--nav-height) + var(--fab-gap));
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
	:global(:root[data-page-in='forward']) .fab {
		animation: var(--motion-spatial-default) var(--motion-spatial) both fab-from-right;
	}
	:global(:root[data-page-in='back']) .fab {
		animation: var(--motion-spatial-default) var(--motion-spatial) both fab-from-left;
	}
	@media (prefers-reduced-motion: reduce) {
		:global(:root[data-page-in]) .fab {
			animation: none;
		}
	}
	@keyframes fab-from-right {
		from {
			margin-right: calc(-1 * var(--page-slide));
		}
	}
	@keyframes fab-from-left {
		from {
			margin-right: var(--page-slide);
		}
	}
	.fab:active {
		background-image: linear-gradient(var(--state-pressed), var(--state-pressed));
	}
	svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
	}
</style>
