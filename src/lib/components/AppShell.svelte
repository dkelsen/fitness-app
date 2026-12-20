<script lang="ts">
	import type { Snippet } from 'svelte';
	import { fabHeight } from './fab.svelte.js';
	import NavBar from './NavBar.svelte';
	import { snackbarHeight } from './room.svelte.js';

	let { children }: { children: Snippet } = $props();

	const snackbarRoom = $derived(snackbarHeight() ? snackbarHeight() + 8 : 0);
</script>

<div class="app" style:--snackbar-room="{snackbarRoom}px">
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
		padding: 0 var(--safe-right) 0 var(--safe-left);
	}
	.scroll {
		flex: 1;
		overflow-y: auto;
	}
</style>
