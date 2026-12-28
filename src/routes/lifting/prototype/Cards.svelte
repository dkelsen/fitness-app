<script lang="ts">
	import SupersetLabel from './SupersetLabel.svelte';
	import { onMount, tick } from 'svelte';
	import OverflowMenu, { type MenuItem } from '#lib/components/OverflowMenu.svelte';
	import Notes from './Notes.svelte';
	import { openNotes } from './notes.svelte.js';
	import PlanLine from './PlanLine.svelte';
	import SetBox from './SetBox.svelte';
	import { bringIntoView } from './tap.js';
	import {
		allLogged,
		exerciseOf,
		groups,
		inProgress,
		labelOf,
		missingCount,
		nextSet,
		setCount,
		type Slot
	} from './state.svelte.js';

	let { menu, onfinish }: { menu: (slot: Slot) => MenuItem[]; onfinish: () => void } = $props();

	const complete = $derived(!missingCount());
	let list = $state<HTMLElement>();
	let end = $state<HTMLElement>();

	onMount(() => {
		if (!inProgress()) return;
		const id = nextSet()?.slot.id;
		void tick().then(() =>
			bringIntoView(id ? list?.querySelector(`[data-slot="${id}"]`) : end, false)
		);
	});

	const columns = (sets: number) => (sets === 4 || sets < 3 ? 2 : 3);
</script>

<div class="cards" bind:this={list}>
	{#each groups() as group (group.id)}
		<section class:superset={group.slots.length > 1}>
			{#if group.slots.length > 1}<SupersetLabel padding="14px 16px 0" />{/if}
			{#each group.slots as slot (slot.id)}
				{@const exercise = exerciseOf(slot.rx.exerciseId)}
				{@const items = allLogged(slot) ? [] : menu(slot)}
				<article data-slot={slot.id}>
					<header>
						<div class="title">
							<h2>
								<span class="letter">{labelOf(slot)}</span>
								{exercise.name}
							</h2>
							<PlanLine rx={slot.rx} timed={exercise.timed} />
							{#if slot.rx.note}
								<button
									class="note state-layer"
									aria-label="Program note for {exercise.name}: {slot.rx.note}"
									onclick={() => openNotes(slot, 'program')}
								></button>
							{/if}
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
					<div class="sets" style:--columns={columns(setCount(slot))}>
						{#each { length: setCount(slot) }, index (index)}
							<SetBox {slot} {index} />
						{/each}
					</div>
					<Notes {slot} place="card" />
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
		border-radius: var(--radius);
		background: var(--surface);
	}
	article {
		padding: 14px 16px;
		scroll-margin: 8px 0 16px;
	}
	.superset article:first-of-type {
		padding-top: 0;
	}
	article + article {
		padding-top: 6px;
	}
	header {
		display: flex;
		align-items: flex-start;
		gap: 4px;
		margin-bottom: 10px;
	}
	.actions {
		display: flex;
		flex: none;
		margin: -10px -21px -10px 0;
	}
	.actions :global(.icon-button svg) {
		width: 20px;
		height: 20px;
	}
	.space {
		width: 48px;
		height: 48px;
	}
	.title {
		position: relative;
		flex: 1;
		min-width: 0;
	}
	.note {
		position: absolute;
		inset: 0;
		width: 100%;
		border-radius: var(--radius);
	}
	h2 {
		margin: 0;
		font-size: 17px;
		font-weight: 700;
		line-height: 28px;
		overflow-wrap: anywhere;
	}
	.letter {
		margin-right: 4px;
		color: var(--letter-colour);
		font: 600 15px var(--font-num);
	}
	.sets {
		display: grid;
		grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
		gap: 8px;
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
