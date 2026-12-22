<script lang="ts">
	import type { Icon as IconPath } from '#lib/navigation/destinations.js';
	import Icon from './Icon.svelte';
	import { actOnlyOnOwnPress } from './press-origin.js';
	import Tooltip from './Tooltip.svelte';
	import { TooltipState } from './tooltip.svelte.js';

	let {
		label,
		icon,
		muted = false,
		danger = false,
		tip = 'below',
		align = 'center',
		onclick,
		onkeydown
	}: {
		label: string;
		icon: IconPath;
		muted?: boolean;
		danger?: boolean;
		tip?: 'above' | 'below';
		align?: 'center' | 'end';
		onclick: () => void;
		onkeydown?: (event: KeyboardEvent) => void;
	} = $props();

	const tooltip = new TooltipState();
</script>

<button
	class="icon-button state-layer"
	class:muted
	class:danger
	aria-label={label}
	{onclick}
	{onkeydown}
	{@attach tooltip.anchor}
	{@attach actOnlyOnOwnPress}
>
	<Icon {icon} />
	<Tooltip tip={tooltip} text={label} place={tip} {align} />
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
	.muted {
		color: var(--muted);
	}
	.danger {
		color: var(--danger-soft);
	}
</style>
