<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { SearchAction } from './search-action.js';
	import Snackbar from './Snackbar.svelte';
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
		title: string;
		subtitle?: string;
		back?: boolean;
		actions?: Snippet;
		search?: SearchAction;
		variant?: 'small' | 'medium' | 'search';
		fab?: Snippet;
		inert?: boolean;
		children: Snippet;
	} = $props();

	let region = $state<HTMLElement>();
</script>

<main {inert} aria-hidden={inert || undefined} tabindex="-1" bind:this={region}>
	<TopAppBar {title} {subtitle} {back} {actions} {search} {variant} />
	<div class="content" class:fab={!!fab}>{@render children()}</div>
</main>
<Snackbar fallback={() => region} />
{@render fab?.()}

<style>
	main:focus {
		outline: none;
	}
	.content {
		padding: 0 var(--page-margin) 20px;
	}
	.content.fab {
		padding-bottom: var(--fab-room);
	}
</style>
