<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import { giveFocus } from '#lib/components/focus.js';
	import { openSetSheet } from './set-sheet.svelte.js';
	import { bringIntoView, screenMoved } from './tap.js';
	import VariantFEntry from './VariantFEntry.svelte';
	import VariantFExercise from './VariantFExercise.svelte';
	import VariantFLine from './VariantFLine.svelte';
	import type { VariantProps } from './variant.js';
	import {
		exerciseOf,
		groups,
		inProgress,
		keyOf,
		labelOf,
		logSet,
		missingSets,
		nextSet,
		numbersOf,
		type,
		type Group,
		type SetRef,
		type Slot
	} from './state.svelte.js';

	let { menu, onfinish }: VariantProps = $props();

	const HOLD_MS = 700;
	const SETTLE_MS = 400;

	const all = $derived(groups());
	const complete = $derived(!missingSets().length);
	const groupOf = (slot: Slot) => all.find((group) => group.slots.some((s) => s.id === slot.id))!;

	let openId = $state(untrack(() => nextSet() && groupOf(nextSet()!.slot).id));
	let picked = $state<string>();
	let hold = $state<SetRef>();
	let just = $state<string>();
	let pending = $state<SetRef>();
	let list = $state<HTMLElement>();
	let end = $state<HTMLElement>();
	let dockHeight = $state(0);
	let timer: ReturnType<typeof setTimeout> | undefined;
	let settling = $state(false);
	let settleTimer: ReturnType<typeof setTimeout> | undefined;
	const busy = $derived(!!hold || settling);

	function settle() {
		clearTimeout(settleTimer);
		settling = true;
		settleTimer = setTimeout(() => (settling = false), SETTLE_MS);
	}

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

	const shownTurn = (group: Group) =>
		hold && groupOf(hold.slot).id === group.id ? hold : turnOf(group);
	const docked = $derived.by(() => {
		const group = all.find((other) => other.id === openId);
		if (!group || group.slots.length < 2) return;
		const turn = shownTurn(group);
		const rows = Math.max(
			...group.slots.map((slot) => {
				const numbers = numbersOf(slot.rx, exerciseOf(slot.rx.exerciseId).timed);
				return Math.ceil((numbers.length + 1) / 6);
			})
		);
		return turn && { turn, rows };
	});
	const dockRoom = $derived(docked ? dockHeight : 0);

	const element = (name: string) => list?.querySelector<HTMLElement>(name);

	function revealTurn() {
		const card = element('[data-turn]');
		if (!card) return;
		const room = document.getElementById('page-scroll')!.clientHeight - 112 - dockRoom;
		const section = card.closest<HTMLElement>('section')!;
		if (docked && section.offsetHeight <= room) bringIntoView(section);
		else if (card.offsetHeight <= room) bringIntoView(card);
		else if (docked) bringIntoView(card.querySelector('.sets'), true, 'end');
		else bringIntoView(card.querySelector('.entry') ?? card);
	}

	function stopHold() {
		clearTimeout(timer);
		hold = undefined;
	}

	async function move(from: Group, finished: boolean) {
		hold = undefined;
		if (finished) {
			const next = nextSet();
			openId = next && groupOf(next.slot).id;
		}
		await tick();
		if (finished) bringIntoView(element(`[data-group="${from.id}"]`));
		if (openId) revealTurn();
		else bringIntoView(end);
	}

	function logged(ref: SetRef) {
		stopHold();
		settle();
		just = keyOf(ref.slot, ref.index);
		picked = undefined;
		const group = groupOf(ref.slot);
		const after = turnOf(group);
		if (after?.slot.id === ref.slot.id) return;
		hold = ref;
		timer = setTimeout(() => void move(group, !after), HOLD_MS);
	}

	function tapReps(ref: SetRef, reps: number) {
		if (busy || !open(ref)) return;
		screenMoved();
		type(ref.slot, ref.index, 'reps', String(reps));
		if (logSet(ref.slot, ref.index)) logged(ref);
	}

	function sheet(ref: SetRef) {
		if (hold) stopHold();
		pending = open(ref) ? { slot: ref.slot, index: ref.index } : undefined;
		openSetSheet(ref.slot, ref.index);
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
		screenMoved();
		settle();
		openId = group.id;
		picked = group.sets.some((ref) => ref.slot.id === slot.id && open(ref)) ? slot.id : undefined;
		await tick();
		const card = element(`[data-group="${group.id}"]`)!;
		document.getElementById('page-scroll')!.scrollTop += card.getBoundingClientRect().top - top;
		giveFocus(card);
		revealTurn();
	}

	onMount(() => {
		settle();
		if (inProgress()) void tick().then(revealTurn);
		return () => {
			clearTimeout(timer);
			clearTimeout(settleTimer);
		};
	});
</script>

<div class="page" style:--dock="{dockRoom}px" bind:this={list}>
	{#each all as group (group.id)}
		{@const superset = group.slots.length > 1}
		<section data-group={group.id} tabindex="-1" class:open={group.id === openId}>
			{#if superset}<p class="label tag">Superset</p>{/if}
			{#if group.id === openId}
				{@const turn = shownTurn(group)}
				{#each group.slots as slot (slot.id)}
					<VariantFExercise
						{slot}
						turn={turn?.slot.id === slot.id ? turn.index : undefined}
						{superset}
						holding={busy}
						{just}
						items={menu(slot)}
						onreps={(index: number, reps: number) => tapReps({ slot, index }, reps)}
						onset={(index: number) => sheet({ slot, index })}
						onother={(index: number) => !busy && sheet({ slot, index })}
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
<button class="finish filled state-layer" class:complete bind:this={end} onclick={onfinish}>
	Finish
</button>

{#if docked}
	{@const { slot, index } = docked.turn}
	<div style:height="{dockHeight}px"></div>
	<div class="dock" bind:offsetHeight={dockHeight}>
		<p class="who">
			{#key slot.id}
				<span class="whose">
					<span class="letter">{labelOf(slot)}</span>
					<span class="exercise">{exerciseOf(slot.rx.exerciseId).name}</span>
				</span>
			{/key}
			<span class="which">Set {index + 1}</span>
		</p>
		<VariantFEntry
			{slot}
			{index}
			rows={docked.rows}
			holding={busy}
			onreps={(at: number, reps: number) => tapReps({ slot, index: at }, reps)}
			onother={(at: number) => !busy && sheet({ slot, index: at })}
		/>
	</div>
{/if}

<style>
	.page {
		display: flex;
		flex-direction: column;
		gap: 8px;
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
		width: 100%;
		min-height: 56px;
		margin-top: 28px;
		border-radius: 12px;
		background: var(--surface);
		font-weight: 700;
	}
	section:focus {
		outline: none;
	}
	.dock {
		position: fixed;
		left: 0;
		right: 0;
		bottom: calc(var(--keyboard, 0px) + var(--snackbar-room));
		z-index: 3;
		padding: 8px var(--page-margin) calc(12px + var(--safe-bottom));
		border-top: 2px solid var(--accent);
		background: var(--surface);
	}
	.who {
		display: flex;
		align-items: center;
		gap: 8px;
		height: 28px;
		margin: 0 0 8px;
		font-size: 17px;
		font-weight: 700;
	}
	.whose {
		display: flex;
		flex: 1;
		align-items: center;
		gap: 8px;
		min-width: 0;
		animation: whose-in var(--motion-spatial-fast) var(--motion-spatial);
	}
	.letter {
		padding: 0 6px;
		border-radius: 6px;
		background: var(--accent);
		color: var(--accent-ink);
		font-family: var(--font-num);
	}
	.exercise {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.which {
		flex: none;
		font: 14px var(--font-num);
		color: var(--muted);
	}
	@keyframes whose-in {
		from {
			opacity: 0;
			translate: 32px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.whose {
			animation: none;
		}
	}
	.finish.complete {
		background: var(--accent);
		color: var(--accent-ink);
	}
</style>
