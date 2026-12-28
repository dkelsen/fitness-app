<script lang="ts">
	// PROTOTYPE: summary is for the "Cycle finished" card.
	let { title, text, summary }: { title: string; text?: string; summary?: string[] } = $props();
</script>

<div class="empty">
	<p class="title">{title}</p>
	{#if text}
		<p>{text}</p>
	{/if}
	{#if summary}
		<p class="summary">
			{#each summary as part (part)}<span>{part}</span>{/each}
		</p>
	{/if}
</div>

<style>
	.empty {
		margin-top: 28px;
		padding: 28px 20px;
		border: 1px dashed var(--line);
		border-radius: var(--radius);
		color: var(--muted);
	}
	p {
		margin: 0;
	}
	.summary {
		margin-top: 16px;
		padding-top: 16px;
		border-top: 1px solid var(--line);
		font-size: 14px;
	}
	.summary span {
		display: block;
	}
	.title {
		color: var(--ink);
		font-size: 20px;
		font-weight: 700;
		letter-spacing: -0.02em;
		line-height: 1.05;
	}
	.title:not(:last-child) {
		margin-bottom: 4px;
	}
</style>
