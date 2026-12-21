<script lang="ts">
	import type { Icon as IconPath } from '#lib/navigation/destinations.js';
	import Icon from './Icon.svelte';
	import { longPress } from './long-press.js';

	let {
		label,
		icon,
		danger = false,
		onclick
	}: {
		label: string;
		icon: IconPath;
		danger?: boolean;
		onclick: () => void;
	} = $props();

	const HIDE_AFTER_MS = 1500;

	let tip = $state(false);
	let hide: ReturnType<typeof setTimeout> | undefined;

	function show() {
		clearTimeout(hide);
		tip = true;
	}
	function later() {
		clearTimeout(hide);
		hide = setTimeout(() => (tip = false), HIDE_AFTER_MS);
	}
</script>

<button
	class="icon-button state-layer"
	class:danger
	aria-label={label}
	{onclick}
	{@attach longPress(show, later)}
	onpointerenter={(event) => event.pointerType === 'mouse' && show()}
	onpointerleave={later}
	onfocus={(event) => event.currentTarget.matches(':focus-visible') && show()}
	onblur={later}
	onkeydown={(event) => event.key === 'Escape' && tip && (tip = false)}
>
	<Icon {icon} />
	{#if tip}
		<span class="tip" aria-hidden="true">{label}</span>
	{/if}
</button>

<style>
	.icon-button {
		position: relative;
		display: grid;
		place-items: center;
		flex: none;
		width: 48px;
		height: 48px;
		border-radius: 24px;
		color: var(--ink);
	}
	.danger {
		color: var(--danger);
	}
	.tip {
		position: absolute;
		top: calc(100% + 4px);
		left: 50%;
		transform: translateX(-50%);
		z-index: 5;
		padding: 4px 8px;
		min-height: 24px;
		border-radius: 4px;
		background: var(--ink);
		color: var(--bg);
		font: 12px/16px var(--font-ui);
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
</style>
