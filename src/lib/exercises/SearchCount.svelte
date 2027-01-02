<script lang="ts">
	import { exerciseCount } from './browse.js';

	let { query, count }: { query: string; count: number } = $props();
</script>

<div role="status">
	{#if count}
		<p class="lead">{exerciseCount(count)}</p>
	{:else}
		<div class="empty">
			<p class="title-small">No Exercise matches “{query}”</p>
		</div>
	{/if}
</div>

<style>
	.empty {
		padding: 40px 0 8px;
		text-align: center;
		color: var(--muted);
	}
	.empty p {
		margin: 0;
	}
	.title-small {
		font-size: 18px;
		font-weight: 700;
		color: var(--ink);
	}
</style>
