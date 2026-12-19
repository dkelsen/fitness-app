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
		padding: 0 var(--safe-right) 0 var(--safe-left);
	}
	.scroll {
		flex: 1;
		overflow-y: auto;
	}
</style>
