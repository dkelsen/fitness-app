<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { LINK_ICON } from '#lib/components/icons.js';
	import { onMount, tick } from 'svelte';
	import OverflowMenu, { type MenuItem } from '#lib/components/OverflowMenu.svelte';
	import Notes from './Notes.svelte';
	import { layout, notesOf } from './notes.svelte.js';
	import PlanLine from './PlanLine.svelte';
	import SetBox from './SetBox.svelte';
	import { bringIntoView } from './tap.js';
	import {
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
		<section>
			{#each group.slots as slot, at (slot.id)}
				{@const exercise = exerciseOf(slot.rx.exerciseId)}
				{@const note = notesOf(slot, 'exercise')[0].text}
				{#if at}
					<div class="joint" role="img" aria-label="Superset">
						<Icon icon={LINK_ICON} size={18} />
					</div>
				{/if}
				<article data-slot={slot.id}>
					<header>
						<div class="title">
							<h2>
								<span class="letter">{labelOf(slot)}</span>
								{exercise.name}
							</h2>
							<PlanLine
								sets={false}
								rx={slot.rx}
								timed={exercise.timed}
								note={layout === '6a' ? note : ''}
							/>
							{#if note && layout === '6c'}
								<p class="second">{note}</p>
							{:else if note && layout === '6e' && !slot.logged.some(Boolean)}
								<p class="second full">{note}</p>
							{/if}
						</div>
						<div class="actions">
							<Notes {slot} place="action" />
							<OverflowMenu
								name={`row-menu:${slot.id}`}
								label="More actions for {exercise.name}"
								items={menu(slot)}
							/>
						</div>
					</header>
					<Notes {slot} place="lines" />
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
{#if inProgress()}
	<button class="finish filled state-layer" class:complete bind:this={end} onclick={onfinish}>
		Finish
	</button>
{/if}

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
	.joint {
		display: flex;
		align-items: center;
		gap: 12px;
		height: 24px;
		margin: 0 16px;
		color: var(--superset-mark);
	}
	.joint::before,
	.joint::after {
		content: '';
		flex: 1;
		height: 1px;
		background: var(--line);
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
	.actions :global(.more) {
		color: var(--muted);
	}
	.title {
		position: relative;
		flex: 1;
		min-width: 0;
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
		font: 400 15px var(--font-num);
	}
	.second {
		margin: 0;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
		font-size: 14px;
		line-height: 20px;
		color: var(--muted);
	}
	.second.full {
		white-space: normal;
		overflow-wrap: anywhere;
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
