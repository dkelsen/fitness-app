<script lang="ts">
	import { openSetSheet } from './set-sheet.svelte.js';
	import { exerciseOf, lastSets, rangeText, valueText, type Slot } from './state.svelte.js';

	let { slot, index }: { slot: Slot; index: number } = $props();

	const exercise = $derived(exerciseOf(slot.rx.exerciseId));
	const logged = $derived(slot.logged[index]);
	const last = $derived(lastSets(slot)[index]);
	const value = $derived(logged ?? last);
	const timed = $derived(logged?.timed ?? exercise.timed);
	const text = $derived(
		value ? `${value.weight ?? 'BW'} × ${value.reps}${timed ? ' s' : ''}` : '–'
	);

	const label = $derived(
		logged
			? `${exercise.name}, Set ${index + 1}, logged: ${valueText(logged, logged.timed)}`
			: `${exercise.name}, Set ${index + 1}: ${rangeText(slot.rx, timed)}${last ? `, last time ${valueText(last, timed)}` : ''}`
	);
</script>

<button
	class="set filled state-layer"
	class:logged
	class:long={text.length >= 10}
	aria-label={label}
	onclick={() => openSetSheet(slot, index)}
>
	{text}
</button>

<style>
	.set {
		height: 48px;
		min-width: 0;
		white-space: nowrap;
		border: 1px solid transparent;
		border-radius: var(--radius);
		background: var(--bg);
		color: var(--muted);
		font: 400 14px var(--font-num);
		letter-spacing: -0.04em;
	}
	.logged {
		border-color: color-mix(in srgb, var(--dim) 50%, var(--raised));
		background: color-mix(in srgb, var(--dim) 50%, var(--raised));
		color: var(--ink);
		font-weight: 700;
	}
	@media (max-width: 370px) {
		.long {
			font-size: 13px;
			letter-spacing: -0.06em;
			word-spacing: -0.3em;
		}
	}
	@media (max-width: 340px) {
		.set {
			font-size: 13px;
		}
		.long {
			font-size: 11.5px;
		}
	}
</style>
