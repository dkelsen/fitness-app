<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';
	import type { Icon as IconShape } from '#lib/navigation/destinations.js';

	let {
		icon,
		onclick,
		element = $bindable(),
		muted = false,
		children
	}: {
		icon?: IconShape;
		onclick: () => void;
		element?: HTMLButtonElement;
		muted?: boolean;
		children: Snippet;
	} = $props();
</script>

<button
	type="button"
	class="text-button state-layer"
	class:with-icon={!!icon}
	class:muted
	bind:this={element}
	{onclick}
>
	{#if icon}<Icon {icon} />{/if}
	{@render children()}
</button>

<style>
	.text-button {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-height: 48px;
		padding: 0 16px;
		border-radius: var(--radius);
		color: var(--accent);
		font-weight: 700;
	}
	.muted {
		color: var(--muted);
		font-size: 14px;
	}
	.with-icon {
		padding-left: 12px;
	}
</style>
