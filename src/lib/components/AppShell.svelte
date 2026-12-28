<script lang="ts">
	import type { Snippet } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { showsNavBar } from '#lib/navigation/destinations.js';
	import { focusAfterBack } from './focus.js';
	import { fabHeight } from './fab.svelte.js';
	import NavBar from './NavBar.svelte';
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
		if (from && to && from.url.pathname !== to.url.pathname)
			focusAfterBack(from.url.pathname + from.url.search);
	});

	const navBar = $derived(showsNavBar(page.url.pathname));
	const snackbarRoom = $derived(room ? `calc(${room}px + var(--snackbar-gap))` : '0px');
</script>

<div class="app" class:without-nav={!navBar} style:--snackbar-room={snackbarRoom}>
	<div
		class="scroll"
		id="page-scroll"
		bind:this={scroller}
		style:scroll-padding-bottom="calc({fabHeight() ? 'var(--fab-room)' : '0px'} + var(--snackbar-room))"
	>
		{@render children()}
	</div>
	{#if navBar}<NavBar />{/if}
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
	.without-nav {
		--nav-height: var(--safe-bottom);
	}
	.without-nav .scroll {
		padding-bottom: var(--safe-bottom);
	}
	.scroll:has(:global([data-sticky])) {
		scroll-padding-top: calc(var(--top-bar-height) + var(--safe-top) + 57px);
	}
</style>
