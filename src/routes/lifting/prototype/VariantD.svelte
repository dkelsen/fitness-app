<script lang="ts">
	import { onMount, tick } from 'svelte';
	import OverflowMenu from '#lib/components/OverflowMenu.svelte';
	import LastTime from './LastTime.svelte';
	import Notes from './Notes.svelte';
	import SetBox from './SetBox.svelte';
	import { bringIntoView } from './tap.js';
	import type { VariantProps } from './variant.js';
	import {
		allLogged,
		app,
		exerciseOf,
		groups,
		inProgress,
		labelOf,
		missingCount,
		nextSet,
		rangeText,
		setCount,
		type Slot
	} from './state.svelte.js';

	let { menu, onfinish }: VariantProps = $props();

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
				{@const items = allLogged(slot) ? [] : menu(slot)}
				<article data-slot={slot.id}>
					<header>
						<div class="title">
							<h2>
								{#if label}<span class="letter">{label}</span>{/if}
								{exercise.name}
							</h2>
							{#if app.variant === 'D4'}
								<p class="plan">{slot.rx.sets} × {rangeText(slot.rx, exercise.timed)}</p>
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
					{#each others(slot) as text (text)}<p class="other">{text}</p>{/each}
					{#if app.variant === 'D6'}<LastTime {slot} />{/if}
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
	.superset {
		box-shadow: inset 2px 0 var(--accent);
	}
	.tag {
		margin: 0;
		padding: 16px 16px 0;
		color: var(--accent);
	}
	article {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 16px;
		scroll-margin: 8px 0 16px;
	}
	.tag + article {
		padding-top: 12px;
	}
	article + article {
		border-top: 1px solid var(--line);
	}
	header {
		display: flex;
		align-items: flex-start;
		gap: 4px;
	}
	.actions {
		display: flex;
		flex: none;
		margin: -12px -21px -12px 0;
	}
	.actions :global(.icon-button svg) {
		width: 20px;
		height: 20px;
		transform: translateX(8px);
	}
	.space {
		width: 48px;
		height: 48px;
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
		color: var(--accent);
		font-family: var(--font-num);
	}
	.plan {
		margin: 4px 0 0;
		font: 14px/20px var(--font-num);
		color: var(--muted);
	}
	.sets {
		display: grid;
		grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
		gap: 8px;
	}
	.other {
		margin: 0;
		font-size: 14px;
		line-height: 20px;
		color: var(--muted);
		overflow-wrap: anywhere;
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
