<!-- The dashed card a page shows while it has nothing to list. `text` is optional: the
	title alone is often enough, and the card shows no how-to text (empty-states.md). -->
<script lang="ts">
	let { title, text }: { title: string; text?: string } = $props();
</script>

<div class="empty">
	<p class="title">{title}</p>
	{#if text}
		<p>{text}</p>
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
