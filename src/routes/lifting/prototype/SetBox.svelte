<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { CHECK_ICON } from '#lib/components/icons.js';
	import { openSetSheet } from './set-sheet.svelte.js';
	import { app, exerciseOf, lastSets, rangeText, valueText, type Slot } from './state.svelte.js';

	let { slot, index }: { slot: Slot; index: number } = $props();

	const exercise = $derived(exerciseOf(slot.rx.exerciseId));
	const logged = $derived(slot.logged[index]);
	const last = $derived(lastSets(slot)[index]);
	const target = $derived(rangeText(slot.rx, exercise.timed));

	const weightText = (weight?: number) => (weight === undefined ? 'BW' : `${weight} kg`);
	const repsText = (reps: number, timed: boolean) => `× ${reps}${timed ? ' s' : ''}`;

	const label = $derived(
		logged
			? `${exerciseOf(logged.exerciseId).name}, Set ${index + 1}, logged: ${valueText(logged, logged.timed)}`
			: `${exercise.name}, Set ${index + 1}: ${target}${last ? `, last time ${valueText(last, exercise.timed)}` : ''}`
	);
</script>

<button
	class="set filled state-layer"
	class:logged
	aria-label={label}
	onclick={() => openSetSheet(slot, index)}
>
	{#if logged}
		<span>{weightText(logged.weight)}</span>
		<span>{repsText(logged.reps, logged.timed)}</span>
		<span class="check"><Icon icon={CHECK_ICON} size={14} /></span>
	{:else if app.variant === 'D4'}
		{#if last}
			<span>{weightText(last.weight)}</span>
			<span>{repsText(last.reps, exercise.timed)}</span>
		{:else}
			<span>–</span>
		{/if}
	{:else if app.variant === 'D5'}
		<span class="range">{target}</span>
		<span class="small">
			{last ? `${last.weight ?? 'BW'} × ${last.reps}${exercise.timed ? ' s' : ''}` : '–'}
		</span>
	{:else}
		<span class="range">{target}</span>
	{/if}
</button>

<style>
	.set {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		height: 72px;
		min-width: 0;
		border: 1px solid color-mix(in srgb, var(--muted) 70%, var(--surface));
		border-radius: var(--radius);
		background: var(--raised);
		color: var(--muted);
		font: 400 15px/20px var(--font-num);
		letter-spacing: -0.03em;
	}
	span {
		white-space: nowrap;
	}
	.range {
		color: var(--ink);
		font-size: 18px;
		font-weight: 600;
		line-height: 24px;
	}
	.small {
		font-size: 14px;
		line-height: 20px;
		letter-spacing: -0.05em;
		word-spacing: -0.2em;
	}
	@media (max-width: 340px) {
		.set {
			font-size: 14px;
			letter-spacing: -0.05em;
		}
	}
	.logged {
		border: 2px solid var(--accent);
		background: color-mix(in srgb, var(--accent) 20%, var(--surface));
		color: var(--ink);
		font-weight: 700;
	}
	.check {
		position: absolute;
		top: -8px;
		right: -6px;
		display: grid;
		place-items: center;
		width: 20px;
		height: 20px;
		border-radius: 50%;
		background: var(--accent);
		color: var(--accent-ink);
	}
</style>
