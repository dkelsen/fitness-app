<script lang="ts">
	let { label, note }: { label?: string; note?: string } = $props();
</script>

{#if label}<p>Last time {label}</p>{/if}
{#if note}<p>Last time: “{note}”</p>{/if}

<style>
	p {
		margin: 4px 0 0;
		font-size: 14px;
		color: var(--muted);
		overflow-wrap: anywhere;
	}
</style>
