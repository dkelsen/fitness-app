<script lang="ts">
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();
</script>

<div class="card">{@render children()}</div>

<style>
	.card {
		display: flex;
		flex-direction: column;
		gap: var(--space-sm);
		min-width: 0;
		padding: var(--space-sm);
		border-radius: var(--radius);
		background: var(--surface);
	}
</style>
