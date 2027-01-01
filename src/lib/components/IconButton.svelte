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
		off = false,
		tip = 'below',
		align = 'center',
		pressed,
		describedby,
		haspopup,
		onclick,
		onkeydown
	}: {
		label: string;
		icon: IconPath;
		muted?: boolean;
		danger?: boolean;
		off?: boolean;
		tip?: 'above' | 'below';
		align?: 'center' | 'end';
		pressed?: boolean;
		describedby?: string;
		haspopup?: 'dialog';
		onclick: (event: MouseEvent) => void;
		onkeydown?: (event: KeyboardEvent) => void;
	} = $props();

	const tooltip = new TooltipState();
</script>

<button
	class="icon-button"
	class:state-layer={!off}
	class:off
	class:muted
	class:danger
	class:toggle={pressed !== undefined}
	class:on={pressed}
	aria-label={label}
	aria-pressed={pressed}
	aria-describedby={describedby}
	aria-haspopup={haspopup}
	aria-disabled={off || undefined}
	onclick={(event) => !off && onclick(event)}
	{onkeydown}
	{@attach tooltip.anchor}
	{@attach actOnlyOnOwnPress}
>
	<Icon {icon} size={pressed === undefined ? 24 : 16} />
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
	.off {
		color: var(--dim);
		cursor: default;
	}
	.toggle {
		color: var(--muted);
	}
	.toggle::before {
		content: '';
		position: absolute;
		inset: 10px;
		border: 1px solid var(--line);
		border-radius: 50%;
		background: var(--bg);
	}
	.toggle.on {
		color: var(--accent);
	}
	.toggle.on::before {
		border-color: var(--accent);
	}
	.toggle :global(svg) {
		position: relative;
	}
</style>
