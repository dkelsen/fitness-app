<!--
	The frame of every page, inside AppShell: <main> with the top app bar (TopAppBar) and
	the page's content, then an optional FAB. Pages set no outer padding or heights of their
	own: the frame takes them from the shell's CSS variables (global.css). With a FAB, the
	content leaves room at its end, so the FAB covers no last row.
	`inert` takes the bar and the content out of reach, for a full-screen surface on top
	(focused search).
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import TopAppBar from './TopAppBar.svelte';

	let {
		title,
		subtitle,
		back = false,
		actions,
		search,
		variant,
		fab,
		inert = false,
		children
	}: {
		/** The page title (TopAppBar). */
		title: string;
		subtitle?: string;
		/** A sub-page: the bar shows ←. */
		back?: boolean;
		/** The bar's trailing actions (TopAppBar). */
		actions?: Snippet;
		/** A search app bar: the bar is the search bar (TopAppBar). */
		search?: { hint: string; onclick: (bar: HTMLButtonElement) => void };
		/** The kind of top app bar; TopAppBar picks one when it is not set. */
		variant?: 'small' | 'medium' | 'search';
		/** The page's FAB (Fab), if it has one. */
		fab?: Snippet;
		inert?: boolean;
		children: Snippet;
	} = $props();
</script>

<!-- The bar is the page's own, so it sits in <main> with the content. -->
<main {inert} aria-hidden={inert || undefined}>
	<TopAppBar {title} {subtitle} {back} {actions} {search} {variant} />
	<div class="content" class:fab={!!fab}>{@render children()}</div>
</main>
{@render fab?.()}

<style>
	.content {
		padding: 0 var(--page-margin) 20px;
	}
	.content.fab {
		padding-bottom: var(--fab-room);
	}
</style>
