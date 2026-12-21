<script lang="ts">
	import { dockFab } from './fab.svelte.js';
	import { longPress } from './long-press.js';

	let {
		label,
		onclick
	}: {
		label: string;
		onclick: (button: HTMLButtonElement) => void;
	} = $props();

	let button = $state<HTMLButtonElement>();
	let tip = $state(false);
	let hide: ReturnType<typeof setTimeout> | undefined;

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
	{@attach dockFab}
	{@attach longPress(show, later)}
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
		<span class="tip" aria-hidden="true" data-testid="fab-tooltip">{label}</span>
	{/if}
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
	.fab:active {
		filter: brightness(0.9);
	}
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
