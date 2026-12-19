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
		title: string;
		subtitle?: string;
		back?: boolean;
		actions?: Snippet;
		search?: { hint: string; onclick: (bar: HTMLButtonElement) => void };
		variant?: 'small' | 'medium' | 'search';
		fab?: Snippet;
		inert?: boolean;
		children: Snippet;
	} = $props();
</script>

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
