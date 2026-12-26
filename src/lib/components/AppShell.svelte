<script lang="ts">
	import type { Snippet } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { focusAfterBack } from './focus.js';
	import { fabHeight } from './fab.svelte.js';
	import NavBar from './NavBar.svelte';
	import { page } from '$app/state';
	import ProgressBar from '../../routes/lifting/prototype/ProgressBar.svelte';
	import Switcher from '../../routes/lifting/prototype/Switcher.svelte';
	import { app as proto, inProgress } from '../../routes/lifting/prototype/state.svelte.js';
	import { snackbarHeight } from './snackbar-height.svelte.js';

	let { children }: { children: Snippet } = $props();

	let scroller = $state<HTMLElement>();
	let room = $state(0);

	$effect(() => {
		const height = snackbarHeight();
		if (height) {
			room = height;
			return;
		}
		const element = scroller;
		if (!element || !room) return;
		const dropWhenEndHidden = () => {
			const gap = parseFloat(getComputedStyle(element).getPropertyValue('--snackbar-gap')) || 0;
			const fromEnd = element.scrollHeight - element.scrollTop - element.clientHeight;
			if (fromEnd >= room + gap) room = 0;
		};
		dropWhenEndHidden();
		element.addEventListener('scroll', dropWhenEndHidden, { passive: true });
		return () => element.removeEventListener('scroll', dropWhenEndHidden);
	});

	afterNavigate((navigation) => {
		if (!snackbarHeight()) room = 0;
		if (navigation.type !== 'popstate' || navigation.delta >= 0) return;
		const { from, to } = navigation;
		if (from && to && from.url.pathname !== to.url.pathname) focusAfterBack(from.url.pathname);
	});

	const logging = $derived(page.url.pathname === '/lifting');
	const progress = $derived(
		!!inProgress() &&
			['/programs', '/exercises', '/history', '/settings'].includes(page.url.pathname)
	);

	const snackbarRoom = $derived(room ? `calc(${room}px + var(--snackbar-gap))` : '0px');
</script>

<div class="app" style:--snackbar-room={snackbarRoom}>
	<Switcher />
	<div
		style:--nav-height={logging
			? 'var(--safe-bottom)'
			: progress
				? 'calc(124px + var(--safe-bottom))'
				: undefined}
		style:margin-bottom={logging && !proto.dock && snackbarHeight()
			? `calc(${snackbarHeight()}px + 2 * var(--snackbar-gap))`
			: undefined}
		class="scroll"
		id="page-scroll"
		bind:this={scroller}
		style:scroll-padding-bottom="calc({fabHeight() ? 'var(--fab-room)' : '0px'} + var(--snackbar-room))"
	>
		{@render children()}
	</div>
	{#if progress}<ProgressBar />{/if}
	{#if !logging}<NavBar />{/if}
</div>

<style>
	.app {
		position: relative;
		display: flex;
		flex-direction: column;
		height: 100dvh;
		overflow-x: clip;
		padding: 0 var(--safe-right) 0 var(--safe-left);
	}
	.scroll {
		flex: 1;
		overflow-y: auto;
		scroll-padding-top: calc(var(--top-bar-height) + var(--safe-top) + 8px);
	}
	.scroll:has(:global([data-sticky])) {
		scroll-padding-top: calc(var(--top-bar-height) + var(--safe-top) + 57px);
	}
</style>
