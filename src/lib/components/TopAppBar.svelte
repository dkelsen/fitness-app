<!--
	The top app bar on every page (Scaffold puts it there). A Material 3 large top app bar in
	our look (app-bar-and-actions.md):
	- The top row stays at the top while the page scrolls. It holds the leading ← on a
	  sub-page (`back`), and the trailing actions (`actions`): one or two IconButtons, then an
	  optional ⋮ (OverflowMenu).
	- Under the row, the page title as a large headline (the page's h1), with an optional
	  subtitle under it. When the headline scrolls under the row, the row fills with the
	  surface colour and shows the title in small type: the bar collapses to a small bar.
	- ← does what Back does: it goes back one history entry, to the page above
	  (back-navigation.md). The history model keeps the parent page under every sub-page,
	  even one the app opened at (navigation.ts).
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import IconButton from './IconButton.svelte';

	let {
		title,
		subtitle,
		back = false,
		actions
	}: {
		/** The page title: the headline, and the small title once collapsed. */
		title: string;
		/** A short line under the headline: where the page sits, or what it is. */
		subtitle?: string;
		/** A sub-page: show the leading ←. */
		back?: boolean;
		/** The trailing actions: one or two IconButtons, then an optional OverflowMenu. */
		actions?: Snippet;
	} = $props();

	let bar = $state<HTMLElement>();
	let headline = $state<HTMLElement>();
	/** The headline is under the row: show the small title and the filled row. */
	let collapsed = $state(false);

	$effect(() => {
		if (!headline || !bar) return;
		const root = document.getElementById('page-scroll');
		const row = bar.offsetHeight;
		const observer = new IntersectionObserver(
			([entry]) => (collapsed = !entry.isIntersecting && entry.boundingClientRect.top < row),
			{ root, rootMargin: `-${row}px 0px 0px 0px` }
		);
		observer.observe(headline);
		return () => observer.disconnect();
	});
</script>

<header class="row" class:collapsed bind:this={bar}>
	{#if back}
		<IconButton
			label="Back"
			icon={{ d: 'M20 12H4M10 6l-6 6 6 6' }}
			onclick={() => history.back()}
		/>
	{/if}
	<span class="small" class:after-back={back} aria-hidden="true">{title}</span>
	{#if actions}<div class="actions">{@render actions()}</div>{/if}
</header>
<div class="expanded">
	<h1 class="headline" bind:this={headline}>{title}</h1>
	{#if subtitle}<p class="label subtitle">{subtitle}</p>{/if}
</div>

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
		transition: background-color 150ms;
	}
	.row.collapsed {
		background: var(--surface);
	}
	.small {
		flex: 1;
		min-width: 0;
		padding: 0 12px;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
		font-size: 20px;
		font-weight: 700;
		opacity: 0;
		transition: opacity 150ms;
	}
	/* With ← the small title starts right after it, as M3's small bar does. */
	.small.after-back {
		padding-left: 4px;
	}
	.collapsed .small {
		opacity: 1;
	}
	.actions {
		display: flex;
		align-items: center;
		flex: none;
	}
	.expanded {
		padding: 0 var(--page-margin) 20px;
	}
	.headline {
		margin: 0;
		font-size: 34px;
		font-weight: 700;
		letter-spacing: -0.02em;
		line-height: 1.05;
		overflow-wrap: anywhere;
	}
	.subtitle {
		margin: 8px 0 0;
	}
	@media (prefers-reduced-motion: reduce) {
		.row,
		.small {
			transition: none;
		}
	}
</style>
