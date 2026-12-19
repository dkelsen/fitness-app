<script lang="ts">
	import type { Snippet } from 'svelte';
	import Dot from '../Dot.svelte';

	let {
		label,
		note,
		dot = false,
		children
	}: {
		label: string;
		note?: string;
		dot?: boolean;
		children?: Snippet;
	} = $props();
</script>

<div class="row settings-row">
	<div class="text">
		<span class="title">
			{label}{#if dot}<Dot />{/if}
		</span>
		{#if note}<span class="support">{note}</span>{/if}
	</div>
	{@render children?.()}
</div>

<style>
	.row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 12px;
		min-height: 48px;
		padding: 12px 0;
	}
	:global(.settings-row + .settings-row) {
		border-top: 1px solid var(--line);
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.title {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		font-size: 17px;
		font-weight: 500;
		overflow-wrap: anywhere;
	}
	.support {
		font-size: 14px;
		color: var(--muted);
	}
</style>
