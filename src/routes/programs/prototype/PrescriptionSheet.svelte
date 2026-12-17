<!--
	PROTOTYPE (issue #12): edit one Prescription in a sheet. Changes apply as you make them,
	so there is no Save or Done: drag the sheet down, tap outside, or go back to close it.
	The numbers read like the plan, "3 × 8–12": Sets, then the two ends of the Rep Range
	(or the Time Range in seconds, in steps of 5). Each is a number field you can type into.
	Delete here is the tap alternative to the swipe on the grid. Order and Supersets live on
	the grid.
-->
<script lang="ts">
	import Sheet from '#lib/components/Sheet.svelte';
	import NumberField from './NumberField.svelte';
	import { exercise, type WorkoutDay } from './data.svelte.js';

	let { day, index, ondelete }: { day: WorkoutDay; index: number; ondelete: () => void } = $props();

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
		<NumberField
			label="Sets"
			suffix="sets"
			value={item.sets}
			set={(n: number) => (item.sets = n)}
			max={10}
		/>
		<span class="sep">×</span>
		<NumberField
			label={ex.timed ? 'Time from' : 'Reps from'}
			suffix={ex.timed ? 's' : 'reps'}
			value={item.low}
			set={setLow}
			{step}
			{max}
		/>
		<span class="sep">–</span>
		<NumberField
			label={ex.timed ? 'Time to' : 'Reps to'}
			suffix={ex.timed ? 's' : 'reps'}
			value={item.high}
			set={setHigh}
			{step}
			{max}
		/>
	</div>
	{#if ex.timed && item.high >= 60}
		<p class="clock">{clock(item.low)}–{clock(item.high)} min</p>
	{/if}

	<label class="note">
		<span class="label">Prescription Note</span>
		<input placeholder="e.g. pause at the bottom" bind:value={item.note} />
	</label>

	<div class="actions">
		<button class="del" onclick={ondelete}>Delete from {day.name}</button>
	</div>
</Sheet>

<style>
	h2 {
		margin: 2px 0 16px;
		font-size: 22px;
	}
	.dose {
		display: grid;
		grid-template-columns: auto auto auto auto auto;
		column-gap: 8px;
		justify-content: center;
		align-items: center;
		padding: 8px 0 16px;
	}
	.sep {
		font: 22px var(--font-num);
		color: var(--muted);
		padding-top: 18px;
	}
	.clock {
		margin: -8px 0 12px;
		text-align: center;
		font: 12px var(--font-num);
		color: var(--muted);
	}
	.actions {
		display: flex;
		justify-content: flex-end;
		padding-top: 8px;
	}
	.del {
		min-height: 48px;
		padding: 0 12px;
		margin-right: -12px;
		color: var(--danger);
		font-weight: 500;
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
