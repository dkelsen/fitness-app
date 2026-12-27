<script lang="ts">
	import { lastTime, type Slot } from './state.svelte.js';

	let { slot }: { slot: Slot } = $props();

	const last = $derived(lastTime(slot));
</script>

{#if last}
	<p>Last time <span class="num">{last.text}</span></p>
{/if}

<style>
	p {
		margin: 0;
		font-size: 14px;
		line-height: 20px;
		color: var(--muted);
		overflow-wrap: anywhere;
	}
	.num {
		font-family: var(--font-num);
		color: var(--ink);
	}
</style>
