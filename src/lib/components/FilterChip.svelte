<script lang="ts">
	import Icon from './Icon.svelte';
	import { CHECK_ICON, DROP_ICON } from './icons.js';
	import { enter } from './motion.js';
	import { actOnlyOnOwnPress } from './press-origin.js';

	let {
		label,
		on,
		menu,
		element = $bindable(),
		onclick
	}: {
		label: string;
		on: boolean;
		menu?: { id: string; name: string; expanded: boolean };
		element?: HTMLButtonElement;
		onclick: () => void;
	} = $props();

	function reveal(mark: HTMLElement) {
		const width = mark.offsetWidth;
		return enter({
			style: (t) =>
				`width: ${t * width}px; margin-left: ${t * -8}px; opacity: ${t}; transform: scale(${t})`
		});
	}
</script>

<button
	type="button"
	class="chip"
	class:on
	class:drop={!!menu}
	id={menu?.id}
	aria-pressed={menu ? undefined : on}
	aria-label={menu?.name}
	aria-haspopup={menu ? 'menu' : undefined}
	aria-expanded={menu?.expanded}
	bind:this={element}
	{onclick}
	{@attach menu ? actOnlyOnOwnPress : undefined}
>
	<span class="pill">
		{#if on && !menu}
			<span class="mark" transition:reveal><Icon icon={CHECK_ICON} size={18} /></span>
		{/if}
		{label}
		{#if menu}<Icon icon={DROP_ICON} size={18} />{/if}
	</span>
</button>

<style>
	.chip {
		flex: none;
		display: grid;
		align-items: center;
		height: 48px;
	}
	.pill {
		display: flex;
		align-items: center;
		height: 32px;
		padding: 0 16px;
		overflow: hidden;
		border: 1px solid var(--line);
		border-radius: 8px;
		font-size: 14px;
		font-weight: 500;
		color: var(--muted);
		white-space: nowrap;
		transition:
			background-color var(--motion-effects-duration) var(--motion-effects),
			border-color var(--motion-effects-duration) var(--motion-effects),
			color var(--motion-effects-duration) var(--motion-effects);
	}
	.chip:active .pill,
	.chip[aria-expanded='true'] .pill {
		background-image: linear-gradient(var(--state-pressed), var(--state-pressed));
	}
	.mark {
		flex: none;
		display: grid;
		align-items: center;
		justify-items: start;
		width: 26px;
		margin-left: -8px;
		overflow: hidden;
		color: var(--accent);
	}
	.on .pill {
		border-color: var(--surface);
		background: var(--surface);
		color: var(--ink);
	}
	.drop .pill {
		gap: 8px;
		padding-right: 8px;
	}
	.chip:focus-visible {
		outline: none;
	}
	.chip:focus-visible .pill {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
	@media (prefers-reduced-motion: reduce) {
		.pill {
			transition: none;
		}
	}
</style>
