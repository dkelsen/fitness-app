<script lang="ts">
	import { lastTime, type Slot } from './state.svelte.js';

	let { slot }: { slot: Slot } = $props();

	const last = $derived(lastTime(slot));
</script>

{#if last}
	<p>
		Last time <span class="num">{last.text}</span>
		{#if last.label}<span class="from">{last.label}</span>{/if}
	</p>
	{#if last.note}<p>“{last.note}”</p>{/if}
{/if}

<style>
	p {
		margin: 0;
		font-size: 14px;
		color: var(--muted);
		overflow-wrap: anywhere;
	}
	p + p {
		margin-top: 2px;
	}
	.num {
		font-family: var(--font-num);
		color: var(--ink);
	}
	.from {
		display: inline-block;
	}
</style>
