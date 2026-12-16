<!--
	PROTOTYPE (issue #12): edit one Prescription in a sheet. Changes apply as you make them,
	so there is no Save or Done: drag the sheet down, tap outside, or go back to close it.
	The numbers read like the plan, "3 × 8–12": Sets, then the two ends of the Rep Range
	(or the Time Range in seconds, in steps of 5). Order, Supersets and delete live on the grid.
-->
<script lang="ts">
	import Sheet from '#lib/components/Sheet.svelte';
	import NumberField from './NumberField.svelte';
	import { exercise, type WorkoutDay } from './data.svelte.js';

	let { day, index }: { day: WorkoutDay; index: number } = $props();

	const item = $derived(day.items[index]);
	const ex = $derived(exercise(item.exerciseId));
	const step = $derived(ex.timed ? 5 : 1);
	const max = $derived(ex.timed ? 600 : 100);

	/** Keeps from ≤ to: raising "from" past "to" raises both, and the other way round. */
	function setLow(n: number) {
		item.low = n;
		if (item.high < n) item.high = n;
	}
	function setHigh(n: number) {
		item.high = n;
		if (item.low > n) item.low = n;
	}
	const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
</script>

<Sheet label="Prescription">
	<div class="label">{ex.timed ? 'Timed · ' : ''}{ex.muscle}</div>
	<h2>{ex.name}</h2>

	<div class="dose">
		<NumberField label="Sets" value={item.sets} set={(n) => (item.sets = n)} max={10} />
		<span class="sep">×</span>
		<NumberField
			label={ex.timed ? 'Seconds from' : 'Reps from'}
			value={item.low}
			set={setLow}
			{step}
			{max}
		/>
		<span class="sep">–</span>
		<NumberField
			label={ex.timed ? 'Seconds to' : 'Reps to'}
			value={item.high}
			set={setHigh}
			{step}
			{max}
		/>
		<span class="cap">Sets</span>
		<span></span>
		<span class="cap wide">
			{#if ex.timed}
				Seconds{#if item.high >= 60}&nbsp;· {clock(item.low)}–{clock(item.high)}{/if}
			{:else}
				Reps
			{/if}
		</span>
	</div>

	<label class="note">
		<span class="label">Prescription Note</span>
		<input placeholder="e.g. pause at the bottom" bind:value={item.note} />
	</label>
</Sheet>

<style>
	h2 {
		margin: 2px 0 16px;
		font-size: 22px;
	}
	.dose {
		display: grid;
		grid-template-columns: auto auto auto auto auto;
		justify-content: center;
		align-items: center;
		column-gap: 10px;
		row-gap: 6px;
		padding: 8px 0 16px;
	}
	.sep {
		font: 22px var(--font-num);
		color: var(--muted);
	}
	.cap {
		font: 11px var(--font-num);
		color: var(--muted);
		text-transform: uppercase;
		letter-spacing: 0.08em;
		text-align: center;
	}
	.cap.wide {
		grid-column: 3 / 6;
	}
	input {
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: var(--radius);
		color: var(--ink);
		padding: 10px;
		font: 16px var(--font-ui);
	}
	.note {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 12px 0 4px;
		border-top: 1px solid var(--line);
	}
</style>
