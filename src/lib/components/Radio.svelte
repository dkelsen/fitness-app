<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';

	let props: Omit<HTMLInputAttributes, 'type'> = $props();
</script>

<input {...props} type="radio" />

<style>
	input {
		appearance: none;
		flex: none;
		display: grid;
		place-items: center;
		width: 20px;
		height: 20px;
		margin: 0 2px;
		border: 2px solid var(--muted);
		border-radius: 50%;
		cursor: inherit;
	}
	input:focus-visible {
		outline: none;
	}
	input:disabled {
		border-color: var(--dim);
	}
	input:checked {
		border-color: var(--accent);
	}
	input:checked::after {
		content: '';
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: var(--accent);
	}
</style>
