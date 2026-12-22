<script lang="ts">
	import type { Snippet } from 'svelte';

	let { title, children }: { title: string; children: Snippet } = $props();
	const id = $props.id();
</script>

<section aria-labelledby={id}>
	<h2 class="label sec" {id}>{title}</h2>
	{@render children()}
</section>

<style>
	h2 {
		margin: 28px 0 0;
	}
</style>
