<!--
	PROTOTYPE (issue #12): the Program's name and the running-Cycle note.
-->
<script lang="ts">
	import { locked, store, type Program } from './data.svelte.js';

	let { prog }: { prog: Program } = $props();
	const isLocked = $derived(locked(prog));
</script>

<div class="label">
	Program{#if isLocked}&nbsp;· <span class="run">Cycle running</span>{/if}
</div>
<input class="title name" bind:value={prog.name} aria-label="Program name" />

{#if isLocked}
	<p class="lock">
		Its shape is locked while the Cycle runs. You can still edit inside each Workout Day.
	</p>
{/if}

<button class="proto-toggle" onclick={() => (store.cycleProgramId = isLocked ? null : prog.id)}>
	PROTOTYPE: {isLocked ? 'end the Cycle' : 'start a Cycle on this Program'}
</button>

<style>
	.run {
		color: var(--accent);
	}
	.name {
		display: block;
		width: 100%;
		background: none;
		border: 0;
		border-bottom: 1px dashed transparent;
		color: var(--ink);
		padding: 0;
		margin: 4px 0 12px;
		font-family: var(--font-ui);
	}
	.name:focus {
		outline: none;
		border-bottom-color: var(--dim);
	}
	.lock {
		color: var(--muted);
		font-size: 14px;
		margin: 0 0 12px;
	}
	.proto-toggle {
		position: fixed;
		right: 8px;
		top: 48px;
		z-index: 40;
		font: 10px var(--font-num);
		border: 1px dashed #fff8;
		color: #fffa;
		padding: 4px 6px;
		border-radius: 4px;
		background: #000c;
	}
</style>
