<!--
	A standard icon button: a 24px icon in a 48 × 48 target, named by `label` for screen
	readers. Use it for the top app bar's leading ← and its trailing actions (TopAppBar).
-->
<script lang="ts">
	import type { Icon as IconPath } from '#lib/navigation/destinations.js';
	import Icon from './Icon.svelte';

	let {
		label,
		icon,
		onclick
	}: {
		/** What the button does ("Back", "Edit"). */
		label: string;
		icon: IconPath;
		onclick: () => void;
	} = $props();
</script>

<button class="icon-button" aria-label={label} {onclick}><Icon {icon} /></button>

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
</style>
