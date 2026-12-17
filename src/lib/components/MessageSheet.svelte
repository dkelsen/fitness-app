<!--
	A sheet with a short message and its buttons, right-aligned (for example "Sign out?"
	with Cancel and Sign out). Pass the buttons as children; give them class "btn", plus
	"danger" for a destructive one.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import Sheet from './Sheet.svelte';

	let { title, text, children }: { title: string; text: string; children: Snippet } = $props();
</script>

<Sheet label={title}>
	<h2>{title}</h2>
	<p>{text}</p>
	<div class="actions">
		{@render children()}
	</div>
</Sheet>

<style>
	h2 {
		margin: 0;
		font-size: 22px;
		font-weight: 700;
	}
	p {
		color: var(--muted);
		margin: 8px 0 20px;
	}
	.actions {
		display: flex;
		gap: 8px;
		justify-content: flex-end;
		flex-wrap: wrap;
	}
	.actions :global(.btn) {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 48px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		padding: 10px 14px;
		font-size: 14px;
		font-weight: 500;
		white-space: nowrap;
	}
	.actions :global(.danger) {
		color: var(--danger);
	}
</style>
