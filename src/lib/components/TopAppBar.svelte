<script lang="ts">
	import { BACK_ICON } from './icons.js';
	import type { Snippet } from 'svelte';
	import IconButton from './IconButton.svelte';
	import type { SearchAction } from './search-action.js';
	import SearchBar from './SearchBar.svelte';
	import { fitSize } from './fit-text.js';
	import { back as goBack } from '#lib/navigation/browser-history.js';

	let {
		title,
		subtitle,
		accentSubtitle = false,
		subtitleLead,
		back = false,
		actions,
		search,
		variant
	}: {
		title: string;
		subtitle?: string;
		accentSubtitle?: boolean;
		subtitleLead?: string;
		back?: boolean;
		actions?: Snippet;
		search?: SearchAction;
		variant?: 'small' | 'medium' | 'search' | 'bare';
	} = $props();

	const kind = $derived(variant ?? (search ? 'search' : back ? 'medium' : 'small'));

	let bar = $state<HTMLElement>();
	let marker = $state<HTMLElement>();
	let scrolled = $state(false);

	$effect(() => {
		if (!marker || !bar) return;
		const root = document.getElementById('page-scroll');
		const row = bar.offsetHeight;
		const observer = new IntersectionObserver(
			([entry]) => (scrolled = entry.intersectionRatio < 0.5 && entry.boundingClientRect.top < row),
			{ root, rootMargin: `-${row}px 0px 0px 0px`, threshold: [0, 0.5, 1] }
		);
		observer.observe(marker);
		return () => observer.disconnect();
	});
</script>

{#snippet line()}
	{#if subtitleLead}<span class="lead">{subtitleLead}</span>&#32;·&#32;{/if}{subtitle}
{/snippet}

<header
	class="row {kind}"
	class:scrolled
	class:with-back={back}
	class:with-actions={!!actions}
	bind:this={bar}
>
	{#if back}
		<IconButton label="Back" icon={BACK_ICON} onclick={() => void goBack()} />
	{/if}
	{#if kind === 'bare'}
		<h1 class="visually-hidden">{title}</h1>
	{:else if kind === 'small'}
		<div class="title" class:after-back={back}>
			<h1>{title}</h1>
			{#if subtitle}<p class="label subtitle" class:accent={accentSubtitle}>
					{@render line()}
				</p>{/if}
		</div>
	{:else if kind === 'medium'}
		<span class="title collapsed-title" class:after-back={back} aria-hidden="true">{title}</span>
	{:else}
		<h1 class="visually-hidden">{title}</h1>
		<div class="search-slot">
			<SearchBar
				hint={search?.hint ?? `Search ${title}`}
				onclick={(bar: HTMLButtonElement) => search?.onclick(bar)}
				attach={search?.attach}
			/>
		</div>
	{/if}
	{#if actions}<div class="actions">{@render actions()}</div>{/if}
</header>
{#if kind === 'medium'}
	<div class="expanded">
		<h1 class="headline" bind:this={marker} {@attach fitSize(title, 2, 24)}>{title}</h1>
		{#if subtitle}<p class="label subtitle" class:accent={accentSubtitle}>{@render line()}</p>{/if}
	</div>
{:else}
	<div class="top" bind:this={marker}></div>
{/if}

<style>
	.row {
		position: sticky;
		top: 0;
		z-index: 3;
		display: flex;
		align-items: center;
		gap: 4px;
		height: calc(var(--top-bar-height) + var(--safe-top));
		padding: var(--safe-top) 4px 0;
		background: var(--bg);
		transition: background-color var(--motion-effects-fast-duration) var(--motion-effects-fast);
	}
	.row.scrolled {
		background: var(--surface-container);
	}
	.title {
		flex: 1;
		min-width: 0;
		padding: 0 12px 0 calc(var(--page-margin) - 4px);
	}
	.title.after-back {
		padding-left: 4px;
	}
	h1,
	.collapsed-title {
		margin: 0;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
		font-size: 22px;
		font-weight: 700;
		line-height: 1.2;
	}
	.title .subtitle {
		margin: 2px 0 0;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	.collapsed-title {
		opacity: 0;
		transition: opacity var(--motion-effects-fast-duration) var(--motion-effects-fast);
	}
	.scrolled .collapsed-title {
		opacity: 1;
	}
	.row.bare {
		height: calc(var(--safe-top) + 24px);
	}
	.row.search {
		height: auto;
		padding: calc(var(--safe-top) + 24px) var(--page-margin) 16px;
	}
	.row.search.with-back {
		padding-left: calc(var(--page-margin) - 12px);
	}
	.row.search.with-actions {
		padding-right: calc(var(--page-margin) - 12px);
	}
	.search-slot {
		flex: 1;
		min-width: 0;
	}
	.actions {
		display: flex;
		align-items: center;
		gap: 8px;
		flex: none;
	}
	.expanded {
		padding: 4px var(--page-margin) 20px;
	}
	.headline {
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 3;
		line-clamp: 3;
		overflow: hidden;
		white-space: normal;
		text-overflow: clip;
		font-size: 28px;
		letter-spacing: -0.01em;
		line-height: 1.15;
		overflow-wrap: anywhere;
	}
	.expanded .subtitle {
		margin: 8px 0 0;
	}
	.subtitle.accent,
	.lead {
		color: var(--accent);
	}
	.top {
		height: 8px;
	}
	@media (prefers-reduced-motion: reduce) {
		.row,
		.collapsed-title {
			transition: none;
		}
	}
</style>
