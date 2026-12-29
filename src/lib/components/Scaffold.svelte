<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { SearchAction } from './search-action.js';
	import ProblemDialog from './ProblemDialog.svelte';
	import Snackbar from './Snackbar.svelte';
	import TopAppBar from './TopAppBar.svelte';

	let {
		title,
		subtitle,
		subtitleLead,
		accentSubtitle = false,
		back = false,
		actions,
		search,
		variant,
		fab,
		footer,
		inert = false,
		children
	}: {
		title: string;
		subtitle?: string;
		subtitleLead?: string;
		accentSubtitle?: boolean;
		back?: boolean;
		actions?: Snippet;
		search?: SearchAction;
		variant?: 'medium';
		fab?: Snippet;
		footer?: Snippet;
		inert?: boolean;
		children: Snippet;
	} = $props();

	let region = $state<HTMLElement>();
</script>

<main
	class:footed={!!footer}
	{inert}
	aria-hidden={inert || undefined}
	tabindex="-1"
	bind:this={region}
>
	<TopAppBar
		{title}
		{subtitle}
		{subtitleLead}
		{accentSubtitle}
		{back}
		{actions}
		{search}
		{variant}
	/>
	<div class="content" class:fab={!!fab}>{@render children()}</div>
	{#if footer}<div class="footer">{@render footer()}</div>{/if}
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
	.footed {
		display: flex;
		flex-direction: column;
		min-height: calc(100dvh - var(--nav-height));
	}
	.footed .content {
		flex: 1 0 auto;
		padding-bottom: 20px;
	}
	.footer {
		position: sticky;
		bottom: calc(-1 * var(--safe-bottom));
		margin-bottom: calc(-1 * var(--safe-bottom));
		padding: 12px var(--page-margin) calc(12px + var(--snackbar-room) + var(--safe-bottom));
		background: var(--bg);
	}
	.content.fab {
		padding-bottom: calc(var(--fab-room) + var(--snackbar-room));
	}
</style>
