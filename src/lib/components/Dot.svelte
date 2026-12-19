<script lang="ts">
	let { decorative = false }: { decorative?: boolean } = $props();
</script>

{#if decorative}
	<span class="dot" aria-hidden="true"></span>
{:else}
	<span class="dot" role="img" aria-label="Changes can't sync"></span>
{/if}

<style>
	.dot {
		display: inline-block;
		flex: none;
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--danger);
	}
</style>
