<script lang="ts">
	import OverflowMenu, { type MenuItem } from '#lib/components/OverflowMenu.svelte';
	import { motionMs } from '#lib/components/motion.js';
	import { giveFocus } from '#lib/components/focus.js';
	import TopAppBar from '#lib/components/TopAppBar.svelte';
	import { closeSheet } from '#lib/navigation/navigation.js';
	import ExerciseNotes from './ExerciseNotes.svelte';
	import { openSetSheet } from './set-sheet.svelte.js';
	import { bringIntoView, screenMoved } from './tap.js';
	import VariantELast from './VariantELast.svelte';
	import { view } from './VariantE.svelte.js';
	import {
		app,
		exerciseOf,
		groups,
		keyOf,
		labelOf,
		lastTime,
		nextSet,
		rangeText,
		setCount,
		valueText,
		type Group,
		type SetRef,
		type Slot
	} from './state.svelte.js';

	let { group, menu }: { group: Group; menu: (slot: Slot) => MenuItem[] } = $props();

	const superset = $derived(group.slots.length > 1);
	const title = $derived(superset ? 'Superset' : exerciseOf(group.slots[0].rx.exerciseId).name);
	const open = (ref: SetRef) => !ref.slot.logged[ref.index];
	const next = $derived.by(() => {
		const overall = nextSet();
		return overall && group.slots.some((slot) => slot.id === overall.slot.id)
			? overall
			: group.sets.find(open);
	});
	const following = $derived.by(() => {
		if (next) return;
		const all = groups();
		const at = all.findIndex((other) => other.id === group.id);
		return [...all.slice(at + 1), ...all.slice(0, at)].find((other) => other.sets.some(open));
	});
	const rounds = $derived(
		Array.from({ length: Math.max(...group.slots.map(setCount)) }, (_, index) =>
			group.sets.filter((ref) => ref.index === index)
		)
	);

	const nextKey = $derived(next && keyOf(next.slot, next.index));
	let body = $state<HTMLElement>();
	let shown: string | undefined;

	$effect(() => {
		if (!height || nextKey === shown) return;
		const first = shown === undefined;
		shown = nextKey;
		const timer = setTimeout(
			() => bringIntoView(body?.querySelector('.set.next'), !first),
			first ? 0 : motionMs('--motion-exit-duration') + 50
		);
		return () => clearTimeout(timer);
	});

	const nameOf = (other: Group) =>
		other.slots.map((slot) => exerciseOf(slot.rx.exerciseId).name).join(' + ');

	function show(other: Group) {
		screenMoved();
		view.id = other.id;
		shown = undefined;
		document.getElementById('page-scroll')!.scrollTop = 0;
	}

	function lastValue(slot: Slot, index: number): string {
		const logged = slot.logged[index];
		const exerciseId = logged?.exerciseId ?? slot.rx.exerciseId;
		const mine = app.history.filter((entry) => entry.exerciseId === exerciseId);
		const exact = mine.findLast(
			(entry) => !entry.free && entry.from === slot.rx.from && entry.to === slot.rx.to
		);
		const value = (exact ?? mine.at(-1))?.sets[index];
		return value ? valueText(value, exerciseOf(exerciseId).timed) : '—';
	}

	let height = $state(0);

	function measure(element: HTMLElement) {
		const scroller = element.closest('#page-scroll')!;
		const observer = new ResizeObserver(() => (height = scroller.clientHeight));
		observer.observe(scroller);
		return () => observer.disconnect();
	}
</script>

<div
	class="exercise-page"
	tabindex="-1"
	style:--page-height="{height}px"
	{@attach measure}
	{@attach giveFocus}
>
	<TopAppBar {title} back variant={superset ? 'small' : undefined}>
		{#snippet actions()}
			{#if !superset}
				{#key group.id}
					<OverflowMenu
						name={`row-menu:${group.slots[0].id}`}
						label="More actions for {title}"
						items={menu(group.slots[0])}
					/>
				{/key}
			{/if}
		{/snippet}
	</TopAppBar>

	<div class="body" bind:this={body}>
		{#each group.slots as slot (slot.id)}
			{@const exercise = exerciseOf(slot.rx.exerciseId)}
			{@const last = lastTime(slot)}
			<section class="about">
				{#if superset}
					<header>
						<h2><span class="letter">{labelOf(slot)}</span> {exercise.name}</h2>
						<OverflowMenu
							name={`row-menu:${slot.id}`}
							label="More actions for {exercise.name}"
							items={menu(slot)}
						/>
					</header>
				{/if}
				<p class="target">
					{setCount(slot)} × {rangeText(slot.rx, exercise.timed)}
				</p>
				<ExerciseNotes {slot} />
				<VariantELast label={last?.label} note={last?.note} />
			</section>
		{/each}

		<div class="heads label" aria-hidden="true">
			<span></span><span>Last time</span><span>Today</span>
		</div>
		{#each rounds as refs, round (round)}
			<div class="round">
				{#each refs as { slot, index } (slot.id)}
					{@const logged = slot.logged[index]}
					{@const exercise = exerciseOf(slot.rx.exerciseId)}
					{@const before = lastValue(slot, index)}
					{@const today = logged
						? valueText(logged, logged.timed)
						: rangeText(slot.rx, exercise.timed)}
					{@const other =
						logged && logged.exerciseId !== slot.rx.exerciseId
							? exerciseOf(logged.exerciseId).name
							: ''}
					<button
						class="set filled state-layer"
						class:next={keyOf(slot, index) === nextKey}
						aria-label="{exercise.name}, Set {index + 1}, last time {before}, {logged
							? 'today'
							: 'target'} {today}"
						onclick={() => openSetSheet(slot, index)}
					>
						<span class="which">
							{#if superset}<span class="letter">{labelOf(slot)}</span>{/if}
							<span>Set {index + 1}</span>
						</span>
						<span class="before">{before}</span>
						<span class="today" class:open={!logged}>{today}</span>
						{#if other}<span class="other">{other}</span>{/if}
					</button>
				{/each}
			</div>
		{/each}
	</div>

	<div class="dock">
		{#if next}
			{@const target = next}
			<button
				class="big filled state-layer"
				onclick={() => openSetSheet(target.slot, target.index)}
			>
				Log {superset ? `${labelOf(target.slot)} ` : ''}Set {target.index + 1}
			</button>
		{:else if following}
			{@const other = following}
			<button class="big filled state-layer" onclick={() => show(other)}>
				<span>Next: {nameOf(other)}</span>
			</button>
		{:else}
			<button
				class="big filled state-layer"
				onclick={() => {
					screenMoved();
					void closeSheet();
				}}
			>
				Back to {app.session?.name}
			</button>
		{/if}
	</div>
</div>

<style>
	:global(main:has(.exercise-page) > header.row),
	:global(main:has(.exercise-page) > .expanded),
	:global(main:has(.exercise-page) > .top) {
		display: none;
	}
	.exercise-page {
		position: relative;
		display: flex;
		flex-direction: column;
		min-height: var(--page-height);
		margin: 0 calc(-1 * var(--page-margin)) calc(-20px - var(--snackbar-room));
		animation: page-in var(--motion-spatial-fast) var(--motion-spatial);
	}
	.exercise-page:focus {
		outline: none;
	}
	.body {
		flex: 1;
		padding: 0 var(--page-margin);
	}
	.about header {
		display: flex;
		align-items: center;
		gap: 4px;
		margin-block: -6px -4px;
	}
	.about header :global(.more) {
		flex: none;
		margin-right: -12px;
	}
	.about + .about {
		margin-top: 8px;
	}
	h2 {
		flex: 1;
		min-width: 0;
		margin: 0;
		font-size: 17px;
		line-height: 1.3;
		overflow-wrap: anywhere;
	}
	.letter,
	.target {
		font-family: var(--font-num);
		color: var(--muted);
	}
	.target {
		margin: 0;
		font-size: 14px;
	}
	.heads,
	.set {
		display: grid;
		grid-template-columns: 52px 1fr 1fr;
		align-items: center;
		column-gap: 8px;
		padding: 0 12px;
	}
	.heads {
		margin: 16px 0 6px;
		border: 2px solid transparent;
		border-width: 0 2px;
	}
	.round {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin-bottom: 16px;
	}
	.set {
		width: 100%;
		min-height: 56px;
		padding-block: 6px;
		border: 2px solid transparent;
		border-radius: 12px;
		background: var(--surface);
		scroll-margin: 72px 0 104px;
		font-family: var(--font-num);
		text-align: left;
	}
	.set.next {
		border-color: var(--accent);
	}
	.which {
		display: flex;
		flex-direction: column;
		font-size: 13px;
		color: var(--muted);
	}
	.before {
		font-size: 15px;
		color: var(--muted);
	}
	.today {
		font-size: 18px;
		font-weight: 700;
	}
	.today.open {
		font-weight: 400;
		color: var(--muted);
	}
	.other {
		grid-column: 3;
		margin-top: 2px;
		font: 13px/1.3 var(--font-ui);
		color: var(--muted);
		overflow-wrap: anywhere;
	}
	.dock {
		position: sticky;
		bottom: 0;
		z-index: 2;
		padding: 8px var(--page-margin) calc(16px + var(--safe-bottom));
		background: var(--bg);
	}
	.big {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		min-height: 64px;
		padding: 8px 16px;
		border-radius: 16px;
		background: var(--accent);
		color: var(--accent-ink);
		font-size: 18px;
		font-weight: 700;
		line-height: 1.3;
	}
	.big span {
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		overflow: hidden;
		overflow-wrap: anywhere;
	}
	@keyframes page-in {
		from {
			left: 100%;
		}
	}
	@keyframes page-fade {
		from {
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.exercise-page {
			animation: page-fade var(--motion-reduced-duration) linear;
		}
	}
</style>
