<script lang="ts">
	import Icon from './Icon.svelte';
	import { CHECK_ICON } from './icons.js';

	let { label, on, onclick }: { label: string; on: boolean; onclick: () => void } = $props();
</script>

<button type="button" class="chip" class:on aria-pressed={on} {onclick}>
	<span class="pill">
		{#if on}
			<Icon icon={CHECK_ICON} size={18} />
		{/if}
		{label}
	</span>
</button>

<style>
	.chip {
		flex: none;
		display: grid;
		align-items: center;
		height: 48px;
	}
	.pill {
		display: flex;
		align-items: center;
		gap: 8px;
		height: 32px;
		padding: 0 16px;
		border: 1px solid var(--line);
		border-radius: 8px;
		font-size: 14px;
		font-weight: 500;
		color: var(--muted);
	}
	.on .pill {
		padding-left: 8px;
		border-color: var(--surface);
		background: var(--surface);
		color: var(--ink);
	}
	.chip:active .pill {
		background-image: linear-gradient(var(--state-pressed), var(--state-pressed));
	}
	.chip:focus-visible {
		outline: none;
	}
	.chip:focus-visible .pill {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
</style>
