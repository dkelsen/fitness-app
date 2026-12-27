<script lang="ts">
	import { onMount, tick } from 'svelte';
	import OverflowMenu from '#lib/components/OverflowMenu.svelte';
	import { motionMs } from '#lib/components/motion.js';
	import ExerciseNotes from './ExerciseNotes.svelte';
	import LastTime from './LastTime.svelte';
	import { openSetSheet } from './set-sheet.svelte.js';
	import { bringIntoView } from './tap.js';
	import type { VariantProps } from './variant.js';
	import {
		exerciseOf,
		groups,
		inProgress,
		keyOf,
		labelOf,
		missingSets,
		nextSet,
		rangeText,
		setCount,
		type Logged,
		type Slot
	} from './state.svelte.js';

	let { menu, onfinish }: VariantProps = $props();

	const next = $derived(nextSet());
	const nextKey = $derived(next && keyOf(next.slot, next.index));
	const complete = $derived(!missingSets().length);
	let list = $state<HTMLElement>();
	let end = $state<HTMLElement>();
	let shownKey: string | undefined;

	const showNext = (smooth: boolean) =>
		bringIntoView(list?.querySelector('.next')?.closest('article') ?? end, smooth);

	onMount(() => {
		shownKey = nextKey;
		if (inProgress()) void tick().then(() => showNext(false));
	});

	$effect(() => {
		if (nextKey === shownKey) return;
		shownKey = nextKey;
		const timer = setTimeout(() => showNext(true), motionMs('--motion-exit-duration') + 50);
		return () => clearTimeout(timer);
	});

	const columns = (sets: number) => (sets === 4 || sets < 3 ? 2 : 3);

	const weightText = (set: Logged) => (set.weight === undefined ? 'BW' : `${set.weight} kg`);

	const others = (slot: Slot) =>
		slot.logged.flatMap((set, index) =>
			set && set.exerciseId !== slot.rx.exerciseId
				? [`Set ${index + 1}: ${exerciseOf(set.exerciseId).name}`]
				: []
		);
</script>

<div class="cards" bind:this={list}>
	{#each groups() as group (group.id)}
		<section class:superset={group.slots.length > 1}>
			{#if group.slots.length > 1}<p class="label tag">Superset</p>{/if}
			{#each group.slots as slot (slot.id)}
				{@const exercise = exerciseOf(slot.rx.exerciseId)}
				{@const label = labelOf(slot)}
				<article>
					<header>
						<div class="title">
							<h2>
								{#if label}<span class="letter">{label}</span>{/if}
								{exercise.name}
							</h2>
							<ExerciseNotes {slot} />
						</div>
						<OverflowMenu
							name={`row-menu:${slot.id}`}
							label="More actions for {exercise.name}"
							items={menu(slot)}
						/>
					</header>
					<div class="sets" style:--columns={columns(setCount(slot))}>
						{#each { length: setCount(slot) }, index (index)}
							{@const logged = slot.logged[index]}
							{@const target = rangeText(slot.rx, exercise.timed)}
							<button
								class="set filled state-layer"
								class:logged
								class:next={keyOf(slot, index) === nextKey}
								aria-label="{exercise.name}, Set {index + 1}: {logged
									? `${weightText(logged)} × ${logged.reps}${logged.timed ? ' s' : ''}`
									: target}"
								onclick={() => openSetSheet(slot, index)}
							>
								{#if logged}
									<span>{weightText(logged)}</span>
									<span>× {logged.reps}{logged.timed ? ' s' : ''}</span>
								{:else}
									{target}
								{/if}
							</button>
						{/each}
					</div>
					{#each others(slot) as text (text)}<p class="other">{text}</p>{/each}
					<LastTime {slot} />
				</article>
			{/each}
		</section>
	{/each}
</div>
<button class="finish filled state-layer" class:complete bind:this={end} onclick={onfinish}>
	Finish
</button>

<style>
	.cards {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	section {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.tag {
		margin: 4px 0 6px 16px;
	}
	article {
		padding: 16px;
		border-radius: 16px;
		background: var(--surface);
		scroll-margin: 8px 0 16px;
	}
	.superset article:not(:last-child) {
		border-bottom-left-radius: 4px;
		border-bottom-right-radius: 4px;
	}
	.superset article + article {
		border-top-left-radius: 4px;
		border-top-right-radius: 4px;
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
		font-size: 18px;
		font-weight: 700;
		line-height: 1.3;
		overflow-wrap: anywhere;
	}
	.letter {
		margin-right: 4px;
		color: var(--muted);
		font-family: var(--font-num);
	}
	.sets {
		display: grid;
		grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
		gap: 8px;
		margin: 16px 0 12px;
	}
	.set {
		display: flex;
		flex-wrap: wrap;
		align-content: center;
		align-items: center;
		justify-content: center;
		column-gap: 6px;
		min-height: 56px;
		padding: 6px 2px;
		border-radius: 12px;
		background: var(--raised);
		font: 600 15px/1.3 var(--font-num);
		letter-spacing: -0.02em;
	}
	.set span {
		white-space: nowrap;
	}
	.set.logged {
		background: none;
		box-shadow: inset 0 0 0 1px var(--line);
	}
	.set.next {
		background: var(--accent);
		color: var(--accent-ink);
		font-weight: 700;
	}
	.other {
		margin: 0 0 4px;
		font-size: 14px;
		color: var(--muted);
	}
	.finish {
		width: 100%;
		min-height: 56px;
		margin-top: 28px;
		border-radius: 12px;
		background: var(--surface);
		font-weight: 700;
	}
	.finish.complete {
		background: var(--accent);
		color: var(--accent-ink);
	}
</style>
