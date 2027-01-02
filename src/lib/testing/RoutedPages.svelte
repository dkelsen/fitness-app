<script lang="ts">
	import type { Component } from 'svelte';
	import { page } from '$app/state';

	let { pages }: { pages: Record<string, Component> } = $props();

	const Shown = $derived(
		pages[page.url.pathname] ?? pages[page.url.pathname.replace(/\/[^/]+$/, '/[id]')]
	);
</script>

{#key page.url.pathname}
	{#if Shown}<Shown />{/if}
{/key}
