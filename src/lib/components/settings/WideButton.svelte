<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		variant,
		type = 'button',
		onclick,
		children
	}: {
		variant: 'primary' | 'outlined';
		type?: 'button' | 'submit';
		onclick?: () => void;
		children: Snippet;
	} = $props();
</script>

<div class="wrap">
	<button class={variant} {type} {onclick}>{@render children()}</button>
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
		border: 1px solid var(--muted);
		border-radius: var(--radius);
		font-size: 16px;
		font-weight: 500;
		white-space: nowrap;
	}
	button:active {
		background-image: linear-gradient(var(--state-pressed), var(--state-pressed));
	}
	.primary {
		background: var(--accent);
		border-color: var(--accent);
		color: var(--accent-ink);
		font-weight: 700;
	}
</style>
