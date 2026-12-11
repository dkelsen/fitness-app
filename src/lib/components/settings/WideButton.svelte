<!--
	A full-width button under a Settings group's rows, or under the error page's text.
	`primary` is the lime one (sign in, Go to Home), `danger` the red-text one (sign out).
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		variant,
		onclick,
		children
	}: { variant: 'primary' | 'danger'; onclick?: () => void; children: Snippet } = $props();
</script>

<div class="wrap">
	<button class={variant} {onclick}>{@render children()}</button>
</div>

<style>
	.wrap {
		padding: 16px 0;
	}
	button {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		width: 100%;
		padding: 14px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		font-size: 16px;
		font-weight: 500;
		white-space: nowrap;
	}
	.primary {
		background: var(--accent);
		border-color: var(--accent);
		color: var(--accent-ink);
		font-weight: 700;
	}
	.danger {
		color: var(--danger);
	}
</style>
