<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import { openSetSheet } from './set-sheet.svelte.js';
	import VariantFExercise from './VariantFExercise.svelte';
	import VariantFLine from './VariantFLine.svelte';
	import type { VariantProps } from './variant.js';
	import {
		exerciseOf,
		groups,
		inProgress,
		keyOf,
		logSet,
		missingSets,
		nextSet,
		type,
		type Group,
		type SetRef,
		type Slot
	} from './state.svelte.js';

	let { menu, onfinish }: VariantProps = $props();

	const HOLD_MS = 700;
	const QUIET_MS = 600;

	const all = $derived(groups());
	const complete = $derived(!missingSets().length);
	const groupOf = (slot: Slot) => all.find((group) => group.slots.some((s) => s.id === slot.id))!;

	let openId = $state(untrack(() => nextSet() && groupOf(nextSet()!.slot).id));
	let picked = $state<string>();
	let hold = $state<SetRef>();
	let just = $state<string>();
	let pending = $state<SetRef>();
	let list = $state<HTMLElement>();
	let timer: ReturnType<typeof setTimeout> | undefined;
	let lastTap = -QUIET_MS;

	const open = (ref: SetRef) => !ref.slot.logged[ref.index];

	function turnOf(group: Group): SetRef | undefined {
		const mine = group.sets.filter(open);
		const next = nextSet();
		return (
			mine.find((ref) => ref.slot.id === picked) ??
			mine.find((ref) => ref.slot.id === next?.slot.id && ref.index === next.index) ??
			mine[0]
		);
	}

	const element = (name: string) => list?.querySelector<HTMLElement>(name);

	function reveal(target: Element | null | undefined) {
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		target?.scrollIntoView({ block: 'nearest', behavior: still ? 'instant' : 'smooth' });
	}

	function revealTurn() {
		const card = element('[data-turn]');
		const room = document.getElementById('page-scroll')!.clientHeight - 112;
		reveal(card && card.offsetHeight > room ? card.querySelector('.entry') : card);
	}

	function stopHold() {
		clearTimeout(timer);
		hold = undefined;
	}

	async function move(from: Group, finished: boolean) {
		hold = undefined;
		lastTap = performance.now();
		if (finished) {
			const next = nextSet();
			openId = next && groupOf(next.slot).id;
		}
		await tick();
		if (finished) reveal(element(`[data-group="${from.id}"]`));
		revealTurn();
	}

	function logged(ref: SetRef) {
		stopHold();
		just = keyOf(ref.slot, ref.index);
		picked = undefined;
		const group = groupOf(ref.slot);
		const after = turnOf(group);
		if (after?.slot.id === ref.slot.id) return;
		hold = ref;
		timer = setTimeout(() => void move(group, !after), HOLD_MS);
	}

	function quiet(event: MouseEvent): boolean {
		const since = event.timeStamp - lastTap;
		lastTap = event.timeStamp;
		return since >= QUIET_MS;
	}

	function tapReps(ref: SetRef, reps: number, event: MouseEvent) {
		if (!quiet(event) || hold || !open(ref)) return;
		type(ref.slot, ref.index, 'reps', String(reps));
		if (logSet(ref.slot, ref.index)) logged(ref);
	}

	function sheet(ref: SetRef, event: MouseEvent) {
		if (hold) stopHold();
		pending = open(ref) ? { slot: ref.slot, index: ref.index } : undefined;
		openSetSheet(ref.slot, ref.index, event.currentTarget);
	}

	$effect(() => {
		const ref = pending;
		if (!ref?.slot.logged[ref.index]) return;
		untrack(() => {
			pending = undefined;
			openId = groupOf(ref.slot).id;
			logged(ref);
		});
	});

	async function openGroup(group: Group, slot: Slot, event: MouseEvent) {
		const line = (event.currentTarget as HTMLElement).closest('[data-group]')!;
		const top = line.getBoundingClientRect().top;
		stopHold();
		openId = group.id;
		picked = group.sets.some((ref) => ref.slot.id === slot.id && open(ref)) ? slot.id : undefined;
		lastTap = event.timeStamp;
		await tick();
		const card = element(`[data-group="${group.id}"]`)!;
		document.getElementById('page-scroll')!.scrollTop += card.getBoundingClientRect().top - top;
		revealTurn();
	}

	onMount(() => {
		if (inProgress()) void tick().then(revealTurn);
		return () => clearTimeout(timer);
	});
</script>

<div class="page" bind:this={list}>
	{#each all as group (group.id)}
		{@const superset = group.slots.length > 1}
		<section data-group={group.id} class:open={group.id === openId}>
			{#if superset}<p class="label tag">Superset</p>{/if}
			{#if group.id === openId}
				{@const turn = hold && groupOf(hold.slot).id === group.id ? hold : turnOf(group)}
				{#each group.slots as slot (slot.id)}
					<VariantFExercise
						{slot}
						turn={turn?.slot.id === slot.id ? turn.index : undefined}
						{superset}
						holding={!!hold}
						{just}
						items={menu(slot)}
						onreps={(index: number, reps: number, event: MouseEvent) =>
							tapReps({ slot, index }, reps, event)}
						onset={(index: number, event: MouseEvent) => sheet({ slot, index }, event)}
						onother={(index: number, event: MouseEvent) =>
							quiet(event) && !hold && sheet({ slot, index }, event)}
						onpick={(event: MouseEvent) => void openGroup(group, slot, event)}
					/>
				{/each}
			{:else}
				<div class="closed">
					{#each group.slots as slot (slot.id)}
						<VariantFLine
							{slot}
							{just}
							name={exerciseOf(slot.rx.exerciseId).name}
							onclick={(event: MouseEvent) => void openGroup(group, slot, event)}
						/>
					{/each}
				</div>
			{/if}
		</section>
	{/each}
</div>
<button class="finish state-layer" class:complete onclick={onfinish}>Finish</button>

<style>
	.page {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin: 0 -8px;
	}
	section {
		scroll-margin: 96px 0 16px;
	}
	section.open {
		display: flex;
		flex-direction: column;
		gap: 2px;
		margin: 8px 0;
	}
	.tag {
		margin: 4px 0 6px 16px;
	}
	.closed {
		overflow: hidden;
		border-radius: 16px;
		background: var(--surface);
	}
	.finish {
		width: calc(100% + 16px);
		min-height: 56px;
		margin: 28px -8px 0;
		border-radius: 12px;
		background: var(--surface);
		font-weight: 700;
	}
	.finish.complete {
		background: var(--accent);
		color: var(--accent-ink);
	}
</style>
