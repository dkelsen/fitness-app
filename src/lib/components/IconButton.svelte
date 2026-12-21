<script lang="ts">
	import type { Icon as IconPath } from '#lib/navigation/destinations.js';
	import Icon from './Icon.svelte';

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
</script>

<button class="icon-button state-layer" class:danger aria-label={label} {onclick}>
	<Icon {icon} />
</button>

<style>
	.icon-button {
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
</style>
