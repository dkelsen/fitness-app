<script lang="ts">
	import type { Snippet } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { focusAfterBack } from './focus.js';
	import { fabHeight } from './fab.svelte.js';
	import NavBar from './NavBar.svelte';
	import { snackbarHeight } from './snackbar-height.svelte.js';

	let { children }: { children: Snippet } = $props();

	afterNavigate((navigation) => {
		if (navigation.type !== 'popstate' || navigation.delta >= 0) return;
		const { from, to } = navigation;
		if (from && to && from.url.pathname !== to.url.pathname) focusAfterBack(from.url.pathname);
	});

	const snackbarRoom = $derived(
		snackbarHeight() ? `calc(${snackbarHeight()}px + var(--snackbar-gap))` : '0px'
	);
</script>

<div class="app" style:--snackbar-room={snackbarRoom}>
	<div
		class="scroll"
		id="page-scroll"
		style:scroll-padding-bottom="calc({fabHeight() ? 'var(--fab-room)' : '0px'} + var(--snackbar-room))"
	>
		{@render children()}
	</div>
	<NavBar />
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
	}
</style>
