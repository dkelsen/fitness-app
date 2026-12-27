<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { CHECK_ICON } from '#lib/components/icons.js';
	import OverflowMenu, { type MenuItem } from '#lib/components/OverflowMenu.svelte';
	import ExerciseNotes from './ExerciseNotes.svelte';
	import LastTime from './LastTime.svelte';
	import VariantFEntry from './VariantFEntry.svelte';
	import {
		exerciseOf,
		keyOf,
		labelOf,
		rangeText,
		setCount,
		type Logged,
		type Slot
	} from './state.svelte.js';

	let {
		slot,
		turn,
		superset,
		holding,
		just,
		items,
		onreps,
		onset,
		onother,
		onpick
	}: {
		slot: Slot;
		turn: number | undefined;
		superset: boolean;
		holding: boolean;
		just: string | undefined;
		items: MenuItem[];
		onreps: (index: number, reps: number, event: MouseEvent) => void;
		onset: (index: number, event: MouseEvent) => void;
		onother: (index: number, event: MouseEvent) => void;
		onpick: (event: MouseEvent) => void;
	} = $props();

	const exercise = $derived(exerciseOf(slot.rx.exerciseId));
	const label = $derived(labelOf(slot));
	const count = $derived(setCount(slot));
	const waiting = $derived(superset && turn === undefined);
	const unfinished = $derived(
		Array.from({ length: count }, (_, index) => index).some((index) => !slot.logged[index])
	);

	const weightText = (set: Logged) => (set.weight === undefined ? 'BW' : `${set.weight} kg`);

	const others = $derived(
		slot.logged.flatMap((set, index) =>
			set && set.exerciseId !== slot.rx.exerciseId
				? [`Set ${index + 1}: ${exerciseOf(set.exerciseId).name}`]
				: []
		)
	);
</script>

{#snippet title()}
	{#if label}<span class="letter">{label}</span>{/if}
	{exercise.name}
{/snippet}

<article
	class:turn={superset && turn !== undefined}
	class:waiting
	data-turn={turn !== undefined || undefined}
>
	<header>
		<div class="title">
			<h2>
				{#if waiting && unfinished}
					<button class="pick" onclick={onpick}>{@render title()}</button>
				{:else}
					{@render title()}
				{/if}
			</h2>
			<ExerciseNotes {slot} />
			<div class="last"><LastTime {slot} /></div>
		</div>
		<OverflowMenu name={`row-menu:${slot.id}`} label="More actions for {exercise.name}" {items} />
	</header>
	<div class="sets" style:--columns={count === 4 || count < 3 ? 2 : 3}>
		{#each { length: count }, index (index)}
			{@const logged = slot.logged[index]}
			{@const fresh = keyOf(slot, index) === just && !!logged}
			{@const text = logged
				? `${weightText(logged)} × ${logged.reps}${logged.timed ? ' s' : ''}`
				: rangeText(slot.rx, exercise.timed)}
			<button
				class="set state-layer"
				class:filled={!!logged}
				class:logged
				class:fresh
				class:current={index === turn && !logged}
				aria-label="{exercise.name}, Set {index + 1}: {text}{fresh ? ', just logged' : ''}"
				aria-current={index === turn && !logged ? 'step' : undefined}
				onclick={(event) => onset(index, event)}
			>
				<span class="number" aria-hidden="true">
					{#if fresh}<Icon icon={CHECK_ICON} size={12} />{/if}
					Set {index + 1}
				</span>
				<span class="value">{text}</span>
			</button>
		{/each}
	</div>
	{#each others as text (text)}<p class="other">{text}</p>{/each}
	{#if turn !== undefined && !superset}
		<VariantFEntry {slot} index={turn} {holding} {onreps} {onother} />
	{/if}
</article>

<style>
	article {
		padding: 16px;
		border-radius: 16px;
		border: 2px solid transparent;
		background: var(--surface);
		scroll-margin: 96px 0 calc(var(--dock, 0px) + 16px);
	}
	article.turn {
		border-color: var(--accent);
	}
	header {
		display: flex;
		align-items: flex-start;
		gap: 4px;
	}
	header :global(.more) {
		flex: none;
		margin: -12px -12px 0 0;
	}
	.title {
		flex: 1;
		min-width: 0;
	}
	h2 {
		margin: 0;
		font-size: 20px;
		font-weight: 700;
		line-height: 1.25;
		overflow-wrap: anywhere;
	}
	.waiting h2 {
		color: var(--muted);
	}
	.pick {
		min-height: 48px;
		margin: -12px 0;
		text-align: left;
		font-weight: 700;
	}
	.letter {
		display: inline-block;
		margin-right: 4px;
		padding: 0 4px;
		border-radius: 6px;
		color: var(--muted);
		font-family: var(--font-num);
	}
	.turn .letter {
		background: var(--accent);
		color: var(--accent-ink);
	}
	.last {
		margin-top: 8px;
	}
	.sets {
		scroll-margin: 96px 0 calc(var(--dock, 0px) + 8px);
		display: grid;
		grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
		gap: 8px;
		margin-top: 12px;
	}
	.set {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-height: 52px;
		padding: 6px 2px;
		border-radius: 12px;
		box-shadow: inset 0 0 0 1px var(--line);
		color: var(--muted);
		font: 14px/1.3 var(--font-num);
		letter-spacing: -0.02em;
	}
	.number {
		display: flex;
		align-items: center;
		gap: 2px;
		font-size: 11px;
		color: var(--muted);
	}
	.set.logged {
		background: var(--raised);
		box-shadow: none;
		color: var(--ink);
		font-weight: 600;
	}
	.set.current {
		box-shadow: inset 0 0 0 2px var(--muted);
		color: var(--ink);
	}
	.set.fresh {
		background: color-mix(in srgb, var(--accent) 18%, var(--surface));
		box-shadow: inset 0 0 0 2px var(--accent);
	}
	.fresh .number {
		color: var(--accent);
		font-weight: 700;
	}
	.other {
		margin: 8px 0 0;
		font-size: 14px;
		color: var(--muted);
	}
</style>
