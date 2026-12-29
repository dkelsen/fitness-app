<script lang="ts">
	import Sheet from '#lib/components/Sheet.svelte';
	import TextButton from '#lib/components/TextButton.svelte';

	let {
		title,
		exercise,
		note,
		onedit
	}: { title: string; exercise: string; note: string; onedit?: () => void } = $props();
</script>

<Sheet label={`${title}, ${exercise}`}>
	<h2>{exercise}</h2>
	<div class="head">
		<h3>{title}</h3>
		{#if onedit}<TextButton onclick={onedit}>Edit</TextButton>{/if}
	</div>
	<p>{note}</p>
</Sheet>

<style>
	h2,
	h3,
	p {
		margin: 0;
	}
	h2,
	p {
		overflow-wrap: anywhere;
	}
	h2 {
		font-size: 19px;
	}
	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		min-height: 48px;
	}
	h3 {
		font-size: 14px;
		font-weight: 500;
		color: var(--muted);
	}
	p {
		white-space: pre-wrap;
	}
</style>
