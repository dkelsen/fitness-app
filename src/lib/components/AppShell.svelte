<!--
	The app's shell, around every page (the root layout): the page area, which scrolls
	(`#page-scroll`, where each page puts its Scaffold), the snackbar, and the navigation bar
	at the bottom. The sizes they share are CSS variables in global.css: --nav-height,
	--top-bar-height, --page-margin, --fab-room and the safe areas (--safe-top,
	--safe-bottom, --safe-left, --safe-right).
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import NavBar from './NavBar.svelte';
	import Snackbar from './Snackbar.svelte';

	let { children }: { children: Snippet } = $props();
</script>

<div class="app">
	<div class="scroll" id="page-scroll">
		{@render children()}
	</div>
	<Snackbar />
	<NavBar />
</div>

<style>
	.app {
		position: relative;
		display: flex;
		flex-direction: column;
		height: 100dvh;
		/* A phone on its side: clear of the notch at the left or right. */
		padding: 0 var(--safe-right) 0 var(--safe-left);
	}
	.scroll {
		flex: 1;
		overflow-y: auto;
	}
</style>
