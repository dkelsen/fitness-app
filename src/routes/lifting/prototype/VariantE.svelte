<script lang="ts">
	import { tick, untrack } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { CHECK_ICON } from '#lib/components/icons.js';
	import { isSheetOpen, openSheet } from '#lib/navigation/navigation.js';
	import { bringIntoView } from './tap.js';
	import type { VariantProps } from './variant.js';
	import VariantEExercise from './VariantEExercise.svelte';
	import { view } from './VariantE.svelte.js';
	import {
		exerciseOf,
		groups,
		inProgress,
		labelOf,
		missingSets,
		nextSet,
		rangeText,
		setCount,
		type Group
	} from './state.svelte.js';

	let { menu, onfinish }: VariantProps = $props();

	const all = $derived(groups());
	const next = $derived(nextSet());
	const open = $derived(
		isSheetOpen('lifting:exercise') ? all.find((group) => group.id === view.id) : undefined
	);
	const complete = $derived(!missingSets().length);
	let list = $state<HTMLElement>();
	let listScroll = 0;
	let wasOpen: boolean | undefined;

	const scroller = () => document.getElementById('page-scroll')!;

	$effect(() => {
		const now = !!open;
		untrack(() => {
			const first = wasOpen === undefined;
			if (now === wasOpen) return;
			wasOpen = now;
			if (now) return;
			void tick().then(() => {
				if (!first) scroller().scrollTop = listScroll;
				if (inProgress()) bringIntoView(list?.querySelector('.next'), false);
			});
		});
	});

	function show(group: Group) {
		listScroll = scroller().scrollTop;
		view.id = group.id;
		void openSheet('lifting:exercise');
	}

	const holds = (group: Group) => group.slots.some((slot) => slot.id === next?.slot.id);
</script>

{#if open}
	<VariantEExercise group={open} {menu} />
{:else}
	<div class="list" bind:this={list}>
		{#each all as group (group.id)}
			<button class="row state-layer" class:next={holds(group)} onclick={() => show(group)}>
				{#if group.slots.length > 1}<span class="label tag">Superset</span>{/if}
				{#each group.slots as slot (slot.id)}
					{@const exercise = exerciseOf(slot.rx.exerciseId)}
					{@const label = labelOf(slot)}
					{@const total = setCount(slot)}
					{@const done = slot.logged.filter(Boolean).length}
					<span class="line">
						<span class="what">
							<span class="name">
								{#if label}<span class="letter">{label}</span>{/if}
								{exercise.name}
							</span>
							<span class="target">{total} × {rangeText(slot.rx, exercise.timed)}</span>
						</span>
						{#if done === total}
							<span class="done" role="img" aria-label="Done">
								<Icon icon={CHECK_ICON} />
							</span>
						{:else}
							<span class="progress" class:started={done}>{done} of {total}</span>
						{/if}
					</span>
				{/each}
			</button>
		{/each}
	</div>
	<button class="finish state-layer" class:complete onclick={onfinish}>Finish</button>
{/if}

<style>
	.list {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin: 0 -8px;
	}
	.row {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 10px;
		min-height: 72px;
		padding: 12px 16px;
		border: 2px solid transparent;
		border-radius: 16px;
		background: var(--surface);
		text-align: left;
		scroll-margin: 8px 0 16px;
	}
	.row.next {
		border-color: var(--accent);
	}
	.tag {
		margin-bottom: -4px;
	}
	.line {
		display: flex;
		align-items: center;
		gap: 12px;
		width: 100%;
	}
	.what {
		flex: 1;
		min-width: 0;
	}
	.name {
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		overflow: hidden;
		font-size: 17px;
		font-weight: 700;
		line-height: 1.3;
		overflow-wrap: anywhere;
	}
	.letter,
	.target,
	.progress {
		font-family: var(--font-num);
		color: var(--muted);
	}
	.target {
		display: block;
		margin-top: 2px;
		font-size: 14px;
	}
	.progress {
		flex: none;
		font-size: 14px;
	}
	.progress.started {
		color: var(--ink);
	}
	.done {
		display: flex;
		flex: none;
	}
	.finish {
		width: calc(100% + 16px);
		min-height: 56px;
		margin: 16px -8px 0;
		border-radius: 12px;
		background: var(--surface);
		font-weight: 700;
	}
	.finish.complete {
		background: var(--accent);
		color: var(--accent-ink);
	}
</style>
