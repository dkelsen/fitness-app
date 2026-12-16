<!--
	PROTOTYPE (issue #12) variant A: edit one Prescription in a sheet. Changes apply as you
	make them (no Save). Set count stepper, Rep/Time Range, Prescription Note, Superset with
	the next one, move up/down, Remove.
-->
<script lang="ts">
	import Sheet from '#lib/components/Sheet.svelte';
	import { closeSheet } from '#lib/navigation/navigation.js';
	import {
		exercise,
		linkedToNext,
		move,
		removePrescription,
		tidy,
		toggleLink,
		type WorkoutDay
	} from './data.svelte.js';

	let { day, index, onmove }: { day: WorkoutDay; index: number; onmove: (i: number) => void } =
		$props();

	const item = $derived(day.items[index]);
	const ex = $derived(exercise(item.exerciseId));
	const hasNext = $derived(index < day.items.length - 1);

	function shift(to: number) {
		move(day.items, index, to);
		tidy(day);
		onmove(to);
	}
	async function remove() {
		removePrescription(day, index);
		await closeSheet();
	}
</script>

<Sheet label="Prescription">
	<div class="label">{ex.timed ? 'Timed · ' : ''}{ex.muscle}</div>
	<h2>{ex.name}</h2>

	<div class="field">
		<span>Sets</span>
		<span class="stepper">
			<button onclick={() => (item.sets = Math.max(1, item.sets - 1))}>−</button>
			<b>{item.sets}</b>
			<button onclick={() => (item.sets = Math.min(10, item.sets + 1))}>+</button>
		</span>
	</div>
	<div class="field">
		<span>{ex.timed ? 'Seconds' : 'Reps'}</span>
		<span class="range">
			<input type="number" inputmode="numeric" bind:value={item.low} />
			<span>–</span>
			<input type="number" inputmode="numeric" bind:value={item.high} />
		</span>
	</div>
	<label class="note">
		<span class="label">Prescription Note</span>
		<input placeholder="e.g. pause at the bottom" bind:value={item.note} />
	</label>

	<div class="grid">
		<button disabled={!hasNext} onclick={() => toggleLink(day, index)}>
			{linkedToNext(day, index) ? '⛓ Unlink from next' : '⛓ Superset with next'}
		</button>
		<button disabled={index === 0} onclick={() => shift(index - 1)}>↑ Move up</button>
		<button disabled={!hasNext} onclick={() => shift(index + 1)}>↓ Move down</button>
		<button class="danger" onclick={remove}>Remove</button>
	</div>
	<button class="done" onclick={() => closeSheet()}>Done</button>
</Sheet>

<style>
	h2 {
		margin: 2px 0 16px;
		font-size: 22px;
	}
	.field {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 10px 0;
		border-top: 1px solid var(--line);
	}
	.stepper,
	.range {
		display: flex;
		align-items: center;
		gap: 10px;
		font-family: var(--font-num);
	}
	.stepper button {
		width: 40px;
		height: 40px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		font-size: 18px;
	}
	.stepper b {
		min-width: 20px;
		text-align: center;
	}
	input {
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: var(--radius);
		color: var(--ink);
		padding: 10px;
		font: 16px var(--font-num);
	}
	.range input {
		width: 64px;
		text-align: center;
	}
	.note {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 10px 0;
		border-top: 1px solid var(--line);
	}
	.note input {
		font-family: var(--font-ui);
	}
	.grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px;
		margin: 12px 0;
	}
	.grid button {
		padding: 12px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		font-size: 14px;
	}
	.grid button:disabled {
		color: var(--dim);
	}
	.danger {
		color: var(--danger);
	}
	.done {
		width: 100%;
		padding: 14px;
		background: var(--accent);
		color: var(--accent-ink);
		border-radius: var(--radius);
		font-weight: 600;
	}
</style>
