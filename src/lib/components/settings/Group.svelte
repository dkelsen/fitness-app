<!-- A titled group of Settings rows. It is a region named by its title. -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let { title, children }: { title: string; children: Snippet } = $props();
	const id = $props.id();
</script>

<section aria-labelledby={id}>
	<h2 {id}>{title}</h2>
	{@render children()}
</section>

<style>
	h2 {
		margin: 28px 0 0;
		font: 11px var(--font-num);
		color: var(--muted);
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}
</style>
