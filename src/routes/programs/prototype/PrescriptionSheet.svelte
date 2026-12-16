<!--
	PROTOTYPE (issue #12): edit one Prescription in a sheet. Changes apply as you make them
	(no Save). Every number is a −/+ stepper: Sets, and the two ends of the Rep Range (or the
	Time Range, in steps of 5 s). Order, Supersets and delete live on the grid.
-->
<script lang="ts">
	import Sheet from '#lib/components/Sheet.svelte';
	import { closeSheet } from '#lib/navigation/navigation.js';
	import { exercise, type WorkoutDay } from './data.svelte.js';

	let { day, index }: { day: WorkoutDay; index: number } = $props();

	const item = $derived(day.items[index]);
	const ex = $derived(exercise(item.exerciseId));
	const step = $derived(ex.timed ? 5 : 1);
	const unit = $derived(ex.timed ? 's' : 'reps');

	function sets(by: number) {
		item.sets = Math.max(1, Math.min(10, item.sets + by));
	}
	/** Keeps from ≤ to: raising "from" past "to" raises both, and the other way round. */
	function low(by: number) {
		item.low = Math.max(step, Math.min(600, item.low + by * step));
		if (item.high < item.low) item.high = item.low;
	}
	function high(by: number) {
		item.high = Math.max(step, Math.min(600, item.high + by * step));
		if (item.low > item.high) item.low = item.high;
	}
</script>

{#snippet stepper(label: string, value: number, change: (by: number) => void)}
	<div class="field">
		<span>{label}</span>
		<span class="stepper">
			<button aria-label="Less {label}" onclick={() => change(-1)}>−</button>
			<b>{value}</b>
			<button aria-label="More {label}" onclick={() => change(1)}>+</button>
		</span>
	</div>
{/snippet}

<Sheet label="Prescription">
	<div class="label">{ex.timed ? 'Timed · ' : ''}{ex.muscle}</div>
	<h2>{ex.name}</h2>

	{@render stepper('Sets', item.sets, sets)}
	{@render stepper(ex.timed ? 'Seconds, from' : 'Reps, from', item.low, low)}
	{@render stepper('to', item.high, high)}
	<p class="sum">
		{item.sets} × {item.low === item.high ? item.low : `${item.low}–${item.high}`}
		{unit}
	</p>

	<label class="note">
		<span class="label">Prescription Note</span>
		<input placeholder="e.g. pause at the bottom" bind:value={item.note} />
	</label>

	<button class="done" onclick={() => closeSheet()}>Done</button>
</Sheet>

<style>
	h2 {
		margin: 2px 0 12px;
		font-size: 22px;
	}
	.field {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 8px 0;
		border-top: 1px solid var(--line);
	}
	.stepper {
		display: flex;
		align-items: center;
		gap: 10px;
		font-family: var(--font-num);
	}
	.stepper button {
		width: 44px;
		height: 44px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		font-size: 20px;
	}
	.stepper b {
		min-width: 36px;
		text-align: center;
		font-size: 18px;
	}
	.sum {
		margin: 4px 0 8px;
		text-align: right;
		font: 13px var(--font-num);
		color: var(--muted);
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
		padding: 10px 0;
		border-top: 1px solid var(--line);
	}
	.done {
		width: 100%;
		margin-top: 8px;
		padding: 14px;
		background: var(--accent);
		color: var(--accent-ink);
		border-radius: var(--radius);
		font-weight: 600;
	}
</style>
