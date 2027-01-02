<script lang="ts">
	import Icon from './Icon.svelte';
	import { CHECK_ICON, DROP_ICON } from './icons.js';
	import { enter } from './motion.js';
	import type { Sheet } from '#lib/navigation/navigation.js';
	import OverflowMenu, { type MenuItem } from './OverflowMenu.svelte';

	type Props = { label: string } & (
		| { on: boolean; onclick: () => void; menu?: never }
		| { menu: { name: Sheet; label: string; items: MenuItem[] }; on?: never; onclick?: never }
	);

	let { label, on, onclick, menu }: Props = $props();

	function reveal(mark: HTMLElement) {
		const width = mark.offsetWidth;
		return enter({
			style: (t) =>
				`width: ${t * width}px; margin-left: ${t * -8}px; opacity: ${t}; transform: scale(${t})`
		});
	}
</script>

{#if menu}
	<OverflowMenu name={menu.name} items={menu.items}>
		{#snippet trigger(opener)}
			<button {...opener} type="button" class="chip on menu" aria-label="{menu.label}: {label}">
				<span class="pill">
					{label}
					<Icon icon={DROP_ICON} size={18} />
				</span>
			</button>
		{/snippet}
	</OverflowMenu>
{:else}
	<button type="button" class="chip" class:on aria-pressed={on} {onclick}>
		<span class="pill">
			{#if on}
				<span class="mark" transition:reveal><Icon icon={CHECK_ICON} size={18} /></span>
			{/if}
			{label}
		</span>
	</button>
{/if}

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
	.menu .pill {
		gap: var(--space-xs);
		padding-right: var(--space-xs);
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
