<script lang="ts">
	import type { Snippet } from 'svelte';
	import { giveFocus } from './focus.js';

	let {
		label,
		tabs,
		selected = $bindable(),
		end,
		sticky = false,
		children
	}: {
		label: string;
		tabs: { id: string; label: string }[];
		selected: string;
		end?: Snippet;
		sticky?: boolean;
		children: Snippet;
	} = $props();

	const id = $props.id();
	let list = $state<HTMLElement>();

	const tabId = (tab: string) => `${id}-tab-${tab}`;

	function keydown(event: KeyboardEvent) {
		const by = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
		if (!by) return;
		event.preventDefault();
		const at = tabs.findIndex((tab) => tab.id === selected);
		selected = tabs[(at + by + tabs.length) % tabs.length].id;
		const chosen = document.getElementById(tabId(selected));
		if (chosen) giveFocus(chosen);
	}

	$effect(() => {
		if (!list) return;
		document
			.getElementById(tabId(selected))
			?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
	});
</script>

<div class="row" class:sticky data-sticky={sticky || undefined}>
	<div class="tabs" role="tablist" aria-label={label} bind:this={list}>
		{#each tabs as tab (tab.id)}
			<button
				id={tabId(tab.id)}
				role="tab"
				class="state-layer"
				aria-selected={tab.id === selected}
				aria-controls="{id}-panel"
				tabindex={tab.id === selected ? 0 : -1}
				onclick={() => (selected = tab.id)}
				onkeydown={keydown}
			>
				{tab.label}
			</button>
		{/each}
	</div>
	{@render end?.()}
</div>
<div id="{id}-panel" role="tabpanel" aria-labelledby={tabId(selected)}>
	{@render children()}
</div>

<style>
	.row {
		display: flex;
		align-items: center;
		padding-right: calc(var(--page-margin) - 12px);
		border-bottom: 1px solid var(--line);
		background: var(--bg);
	}
	.sticky {
		position: sticky;
		top: calc(var(--top-bar-height) + var(--safe-top));
		z-index: 2;
	}
	.tabs {
		flex: 1;
		min-width: 0;
		display: flex;
		padding-left: calc(var(--page-margin) - 16px);
		scroll-padding-inline: calc(var(--page-margin) - 16px);
		overflow-x: auto;
		scrollbar-width: none;
	}
	[role='tab'] {
		flex: none;
		position: relative;
		min-width: 48px;
		height: 48px;
		padding: 0 16px;
		font-size: 14px;
		font-weight: 500;
		color: var(--muted);
		white-space: nowrap;
	}
	[role='tab'][aria-selected='true'] {
		color: var(--accent);
	}
	[role='tab'][aria-selected='true']::after {
		content: '';
		position: absolute;
		left: 16px;
		right: 16px;
		bottom: 0;
		height: 3px;
		border-radius: 3px 3px 0 0;
		background: var(--accent);
	}
	[role='tab']:focus-visible {
		outline-offset: -2px;
	}
</style>
