<script lang="ts">
	import { app, exerciseOf, lastTime, rangeText, type Slot } from './state.svelte.js';

	let { slot, letter }: { slot: Slot; letter?: string } = $props();

	const exercise = $derived(exerciseOf(slot.rx.exerciseId));
	const last = $derived(lastTime(slot));
</script>

<h2>
	{#if letter}<span class="letter">{letter}</span>{/if}
	{exercise.name}
</h2>
<p class="plan">
	{slot.rx.sets} × {rangeText(slot.rx, exercise.timed)}{slot.swapped ? ' · Swapped today' : ''}
</p>
{#if slot.rx.note}<p class="note">{slot.rx.note}</p>{/if}
{#if app.exerciseNotes[exercise.id]}
	<p class="note"><span class="label">Exercise Note</span> {app.exerciseNotes[exercise.id]}</p>
{/if}
{#if slot.note}
	<p class="note"><span class="label">Today</span> {slot.note}</p>
{/if}
{#each Object.entries(slot.kept) as [id, text] (id)}
	<p class="note"><span class="label">Today · {exerciseOf(id).name}</span> {text}</p>
{/each}
{#if last}
	<div class="last">
		<p>
			<span class="label">Last time</span>
			<span class="num">{last.text}</span>
			{#if last.label}<span class="from">{last.label}</span>{/if}
		</p>
		{#if last.note}<p class="said">“{last.note}”</p>{/if}
	</div>
{/if}

<style>
	h2 {
		margin: 10px 0 2px;
		font-size: 17px;
		font-weight: 700;
		line-height: 1.3;
		overflow-wrap: anywhere;
	}
	.letter {
		color: var(--accent);
		margin-right: 4px;
	}
	p {
		margin: 2px 0 0;
		font-size: 14px;
		color: var(--muted);
		overflow-wrap: anywhere;
	}
	.plan,
	.num {
		font-family: var(--font-num);
	}
	.note {
		color: var(--ink);
	}
	.last {
		margin-top: 8px;
		padding-left: 8px;
		border-left: 2px solid var(--line);
	}
	.num {
		color: var(--ink);
	}
	.from {
		display: inline-block;
	}
	.said {
		font-style: italic;
	}
</style>
