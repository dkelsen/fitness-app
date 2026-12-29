<script lang="ts">
	import type { ResolvedPathname } from '$app/types';
	import type { Snippet } from 'svelte';

	let {
		variant,
		type = 'button',
		href,
		onclick,
		children
	}: {
		variant: 'primary' | 'outlined' | 'surface';
		type?: 'button' | 'submit';
		href?: ResolvedPathname;
		onclick?: (event: MouseEvent) => void;
		children: Snippet;
	} = $props();
</script>

{#if href}
	<a class="{variant} state-layer" {href} {onclick}>{@render children()}</a>
{:else}
	<div class="wrap">
		<button class={variant} {type} {onclick}>{@render children()}</button>
	</div>
{/if}

<style>
	.wrap {
		padding: 16px 0;
	}
	a,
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
	a {
		text-decoration: none;
	}
	a:active,
	button:active {
		background-image: linear-gradient(var(--state-pressed), var(--state-pressed));
	}
	.surface {
		background-color: var(--surface);
		border-color: var(--surface);
		font-weight: 700;
	}
	.primary {
		background: var(--accent);
		border-color: var(--accent);
		color: var(--accent-ink);
		font-weight: 700;
	}
	a.primary {
		padding: 16px;
		border: 0;
	}
</style>
