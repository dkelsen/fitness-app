<!--
	PROTOTYPE (issue #12), shared by every variant: the Program's name, the running-Cycle
	note, Workout Days per week, and a preview of the first Cycle Weeks.
-->
<script lang="ts">
	import { locked, shapeChange, store, weeks, type Program } from './data.svelte.js';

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

<div class="perweek">
	<span>Workout Days per week</span>
	<span class="stepper" class:dim={isLocked}>
		<button
			aria-label="Fewer"
			onclick={() => shapeChange(prog, () => (prog.perWeek = Math.max(1, prog.perWeek - 1)))}
		>
			−
		</button>
		<b>{prog.perWeek}</b>
		<button
			aria-label="More"
			onclick={() => shapeChange(prog, () => (prog.perWeek = Math.min(7, prog.perWeek + 1)))}
		>
			+
		</button>
	</span>
</div>
<div class="weeks">
	{#each weeks(prog) as week, w (w)}
		<div><span class="wk">W{w + 1}</span>{week.join(' · ')}</div>
	{/each}
</div>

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
	.perweek {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 10px 0;
		border-top: 1px solid var(--line);
	}
	.stepper {
		display: flex;
		align-items: center;
		gap: 12px;
		font-family: var(--font-num);
	}
	.stepper button {
		width: 36px;
		height: 36px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		font-size: 18px;
	}
	.dim button {
		color: var(--dim);
	}
	.weeks {
		font: 12px/1.7 var(--font-num);
		color: var(--muted);
		padding-bottom: 12px;
		border-bottom: 1px solid var(--line);
		margin-bottom: 20px;
	}
	.wk {
		color: var(--dim);
		margin-right: 8px;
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
