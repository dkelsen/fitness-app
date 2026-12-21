<script lang="ts">
	import type { Icon as IconPath } from '#lib/navigation/destinations.js';
	import Icon from './Icon.svelte';
	import Tooltip from './Tooltip.svelte';
	import { TooltipState } from './tooltip.svelte.js';

	let {
		label,
		icon,
		danger = false,
		muted = false,
		tip = 'below',
		align = 'center',
		onclick,
		onkeydown
	}: {
		label: string;
		icon: IconPath;
		danger?: boolean;
		muted?: boolean;
		tip?: 'above' | 'below';
		align?: 'center' | 'end';
		onclick: () => void;
		onkeydown?: (event: KeyboardEvent) => void;
	} = $props();

	const tooltip = new TooltipState();
</script>

<button
	class="icon-button state-layer"
	class:danger
	class:muted
	aria-label={label}
	{onclick}
	{onkeydown}
	{@attach tooltip.anchor}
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
	.danger {
		color: var(--danger);
	}
	.muted {
		color: var(--muted);
	}
</style>
