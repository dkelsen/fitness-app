<!--
	The top app bar on every page (Scaffold puts it there), as M3 Expressive app bars in our
	look (app-bar-and-actions.md). Three kinds; Scaffold picks one from what the page passes:
	- `small` (a top-level page, no `back`): one 64px row with the title (the page's h1) at
	  the left and the trailing actions at the right. No empty row above the title.
	- `medium` (a sub-page, `back`): the row holds ← and the actions; the headline (the h1,
	  up to two lines, with an optional subtitle) sits under it. When the headline scrolls
	  under the row, the row shows the title small: the bar collapses into a small bar and
	  stays small until the headline is back, at the top of the page.
	- `search` (`search` set: a page where search is key): the search bar is the bar itself,
	  with ← before it on a sub-page and the actions after it. The title is the h1 for
	  screen readers only.
	The row stays at the top while the page scrolls. It starts in the page's background
	colour and fills with the surface container colour, with no shadow, once the page
	scrolls (app-bar-and-actions.md: "fill with a contrasting color on scroll").
	← does what Back does: it goes back one history entry, to the page above
	(back-navigation.md). The history model keeps the parent page under every sub-page,
	even one the app opened at (navigation.ts).
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import IconButton from './IconButton.svelte';
	import SearchBar from './SearchBar.svelte';

	let {
		title,
		subtitle,
		back = false,
		actions,
		search,
		variant
	}: {
		/** The page title: the h1, and the small title once a medium bar collapses. */
		title: string;
		/** A short line under the title: where the page sits, or what it is. */
		subtitle?: string;
		/** A sub-page: show the leading ←. */
		back?: boolean;
		/** The trailing actions: one or two IconButtons, then an optional OverflowMenu. */
		actions?: Snippet;
		/** Makes it a search app bar: the search bar's hint, and what a tap on it does. */
		search?: { hint: string; onclick: (bar: HTMLButtonElement) => void };
		/** The kind of bar. By default: `search` with `search`, else `medium` with `back`, else `small`. */
		variant?: 'small' | 'medium' | 'search';
	} = $props();

	const kind = $derived(variant ?? (search ? 'search' : back ? 'medium' : 'small'));

	let bar = $state<HTMLElement>();
	/** What must scroll under the row before it fills: the headline, or the page's top. */
	let marker = $state<HTMLElement>();
	/** The page has scrolled (the marker is under the row): fill the row. */
	let scrolled = $state(false);

	$effect(() => {
		if (!marker || !bar) return;
		const root = document.getElementById('page-scroll');
		const row = bar.offsetHeight;
		const observer = new IntersectionObserver(
			([entry]) => (scrolled = !entry.isIntersecting && entry.boundingClientRect.top < row),
			{ root, rootMargin: `-${row}px 0px 0px 0px` }
		);
		observer.observe(marker);
		return () => observer.disconnect();
	});
</script>

<header
	class="row {kind}"
	class:scrolled
	class:with-back={back}
	class:with-actions={!!actions}
	bind:this={bar}
>
	{#if back}
		<IconButton
			label="Back"
			icon={{ d: 'M20 12H4M10 6l-6 6 6 6' }}
			onclick={() => history.back()}
		/>
	{/if}
	{#if kind === 'small'}
		<div class="title" class:after-back={back}>
			<h1>{title}</h1>
			{#if subtitle}<p class="label subtitle">{subtitle}</p>{/if}
		</div>
	{:else if kind === 'medium'}
		<span class="title collapsed-title" class:after-back={back} aria-hidden="true">{title}</span>
	{:else}
		<h1 class="visually-hidden">{title}</h1>
		<div class="search-slot">
			<SearchBar
				hint={search?.hint ?? `Search ${title}`}
				onclick={(bar: HTMLButtonElement) => search?.onclick(bar)}
			/>
		</div>
	{/if}
	{#if actions}<div class="actions">{@render actions()}</div>{/if}
</header>
{#if kind === 'medium'}
	<div class="expanded">
		<h1 class="headline" bind:this={marker}>{title}</h1>
		{#if subtitle}<p class="label subtitle">{subtitle}</p>{/if}
	</div>
{:else}
	<!-- The page's top: once it is under the row, the page has scrolled. -->
	<div class="top" bind:this={marker}></div>
{/if}

<style>
	.row {
		position: sticky;
		top: 0;
		z-index: 2;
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
	/* With ← the title starts right after it, as M3's small bar does. */
	.title.after-back {
		padding-left: 4px;
	}
	/* M3 small app bar: the title in Title large. */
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
		transition: opacity 150ms;
	}
	.scrolled .collapsed-title {
		opacity: 1;
	}
	/* M3 search app bar: the 56px search bar with M3's 24px unfocused margin above it and
	   at each side (the page margin, so the bar lines up with the content). Under it, 16px here and the 8px `.top` give the content 24px of room.
	   ← and the actions keep their icon 24px from the screen edge: the 48px button starts
	   12px in. */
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
		flex: none;
	}
	/* M3 medium flexible app bar: the headline in Headline medium, up to two lines. */
	.expanded {
		padding: 4px var(--page-margin) 20px;
	}
	.headline {
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		white-space: normal;
		font-size: 28px;
		letter-spacing: -0.01em;
		line-height: 1.15;
		overflow-wrap: anywhere;
	}
	.expanded .subtitle {
		margin: 8px 0 0;
	}
	/* A little room between a one-row bar and the content. */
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
