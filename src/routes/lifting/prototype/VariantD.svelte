<script lang="ts">
	import { onMount, tick } from 'svelte';
	import OverflowMenu from '#lib/components/OverflowMenu.svelte';
	import { motionMs } from '#lib/components/motion.js';
	import LastTime from './LastTime.svelte';
	import Notes from './Notes.svelte';
	import { editNote, notesOf } from './notes.svelte.js';
	import { openSetSheet } from './set-sheet.svelte.js';
	import { bringIntoView } from './tap.js';
	import type { VariantProps } from './variant.js';
	import {
		allLogged,
		app,
		exerciseOf,
		groups,
		inProgress,
		keyOf,
		labelOf,
		missingCount,
		nextSet,
		rangeText,
		setCount,
		type Logged,
		type Slot
	} from './state.svelte.js';

	let { menu, onfinish }: VariantProps = $props();

	const next = $derived(nextSet());
	const nextKey = $derived(next && keyOf(next.slot, next.index));
	const complete = $derived(!missingCount());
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

	function itemsOf(slot: Slot) {
		const items = allLogged(slot) ? [] : menu(slot);
		if (app.variant !== 'D3') return items;
		const [exercise] = notesOf(slot);
		if (exercise.text) return items;
		return [{ label: 'Add note', run: () => editNote(slot, exercise) }, ...items];
	}

	const columns = (sets: number) => (sets === 4 || sets < 3 ? 2 : 3);

	const weightText = (set: Logged) => (set.weight === undefined ? 'BW' : `${set.weight} kg`);

	function others(slot: Slot): string[] {
		const old: Record<string, number[]> = {};
		slot.logged.forEach((set, index) => {
			if (set && set.exerciseId !== slot.rx.exerciseId)
				(old[set.exerciseId] ??= []).push(index + 1);
		});
		return Object.entries(old).map(([id, sets]) => {
			const run = sets.length > 1 && sets.at(-1)! - sets[0] === sets.length - 1;
			const numbers = run ? `${sets[0]}–${sets.at(-1)}` : sets.join(', ');
			return `${sets.length > 1 ? 'Sets' : 'Set'} ${numbers}: ${exerciseOf(id).name}`;
		});
	}
</script>

<div class="cards" bind:this={list}>
	{#each groups() as group (group.id)}
		<section class:superset={group.slots.length > 1}>
			{#if group.slots.length > 1}<p class="label tag">Superset</p>{/if}
			{#each group.slots as slot (slot.id)}
				{@const exercise = exerciseOf(slot.rx.exerciseId)}
				{@const label = labelOf(slot)}
				{@const items = itemsOf(slot)}
				<article data-slot={slot.id}>
					<header>
						<div class="title">
							<h2>
								{#if label}<span class="letter">{label}</span>{/if}
								{exercise.name}
							</h2>
						</div>
						<div class="actions">
							<Notes {slot} place="action" />
							{#if items.length}
								<OverflowMenu
									name={`row-menu:${slot.id}`}
									label="More actions for {exercise.name}"
									{items}
								/>
							{:else}
								<span class="space"></span>
							{/if}
						</div>
					</header>
					<Notes {slot} place="top" />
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
					<div class="below">
						{#each others(slot) as text (text)}<p class="other">{text}</p>{/each}
						<LastTime {slot} />
						<Notes {slot} place="bottom" />
					</div>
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
		gap: 12px;
	}
	section {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.tag {
		margin: 0 0 8px 16px;
	}
	article {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 16px;
		border-radius: var(--radius);
		background: var(--surface);
		scroll-margin: 8px 0 16px;
	}
	header {
		display: flex;
		align-items: flex-start;
		gap: 4px;
	}
	.actions {
		display: flex;
		flex: none;
		gap: 8px;
		margin: -12px -12px -12px 0;
	}
	.space {
		width: 48px;
		height: 48px;
	}
	.below {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.below:not(:has(*)) {
		display: none;
	}
	.title {
		flex: 1;
		min-width: 0;
	}
	h2 {
		margin: 0;
		font-size: 18px;
		font-weight: 700;
		line-height: 24px;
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
	}
	.set {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-height: 64px;
		padding: 8px;
		border-radius: var(--radius);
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
		margin: 0;
		font-size: 14px;
		line-height: 20px;
		color: var(--muted);
	}
	.finish {
		width: 100%;
		min-height: 56px;
		margin-top: 28px;
		border-radius: var(--radius);
		background: var(--surface);
		font-weight: 700;
	}
	.finish.complete {
		background: var(--accent);
		color: var(--accent-ink);
	}
</style>
