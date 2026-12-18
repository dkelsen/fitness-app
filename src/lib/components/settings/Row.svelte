<!--
	One Settings row: a label with an optional small line under it on the left, and
	whatever the row passes as children (a pill, a value) on the right. `dot` marks the
	line that says why Settings in the navigation bar shows the dot.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import Dot from '../Dot.svelte';

	let {
		label,
		note,
		muted = false,
		dot = false,
		children
	}: {
		label: string;
		note?: string;
		muted?: boolean;
		/** Marks the line that says why Settings in the navigation bar shows the dot. */
		dot?: boolean;
		children?: Snippet;
	} = $props();
</script>

<div class="row settings-row">
	<div>
		<span class:muted class="label">
			{label}{#if dot}<Dot />{/if}
		</span>
		{#if note}<small>{note}</small>{/if}
	</div>
	{@render children?.()}
</div>

<style>
	.row {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 12px;
		padding: 16px 0;
	}
	/* Dividers go between list items only (DESIGN.md): a line above every row but the first. */
	:global(.settings-row + .settings-row) {
		border-top: 1px solid var(--line);
	}
	.label {
		display: inline-flex;
		align-items: center;
		gap: 8px;
	}
	.muted {
		color: var(--muted);
	}
	small {
		display: block;
		margin-top: 2px;
		font: 12px var(--font-num);
		color: var(--muted);
	}
</style>
