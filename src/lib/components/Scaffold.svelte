<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { SearchAction } from './search-action.js';
	import ProblemDialog from './ProblemDialog.svelte';
	import Snackbar from './Snackbar.svelte';
	import TopAppBar from './TopAppBar.svelte';

	let {
		title,
		subtitle,
		accentSubtitle = false,
		subtitleLead,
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
		accentSubtitle?: boolean;
		subtitleLead?: string;
		back?: boolean;
		actions?: Snippet;
		search?: SearchAction;
		variant?: 'small' | 'medium' | 'search' | 'bare';
		fab?: Snippet;
		inert?: boolean;
		children: Snippet;
	} = $props();

	let region = $state<HTMLElement>();
</script>

<main {inert} aria-hidden={inert || undefined} tabindex="-1" bind:this={region}>
	<TopAppBar
		{title}
		{subtitle}
		{accentSubtitle}
		{subtitleLead}
		{back}
		{actions}
		{search}
		{variant}
	/>
	<div class="content" class:fab={!!fab}>{@render children()}</div>
</main>
<Snackbar fallback={() => region} />
<ProblemDialog />
{@render fab?.()}

<style>
	main:focus {
		outline: none;
	}
	.content {
		padding: 0 var(--page-margin) calc(20px + var(--snackbar-room));
	}
	.content.fab {
		padding-bottom: calc(var(--fab-room) + var(--snackbar-room));
	}
</style>
