<script lang="ts">
	import { tick } from 'svelte';
	import OverflowMenu from '#lib/components/OverflowMenu.svelte';
	import VariantCDock from './VariantCDock.svelte';
	import type { VariantProps } from './variant.js';
	import {
		app,
		cancelEdit,
		editSet,
		exerciseOf,
		groups,
		keyOf,
		missingSets,
		nextSet,
		rangeText,
		setCount,
		setLabel,
		type Group,
		type SetRef,
		type Slot
	} from './state.svelte.js';

	let { menu, onfinish }: VariantProps = $props();

	let picked = $state<string>();
	let dockRoom = $state(0);
	let height = $state(0);
	let overview = $state<HTMLElement>();
	let finishButton = $state<HTMLButtonElement>();

	const all = $derived(groups().flatMap((group) => group.sets.map((ref) => ({ group, ...ref }))));
	const complete = $derived(!missingSets().length);
	const current = $derived.by(() => {
		const find = (key?: string) => all.find((ref) => keyOf(ref.slot, ref.index) === key);
		const open = find(picked);
		const next = nextSet();
		return (
			find(app.editing) ??
			(open && !open.slot.logged[open.index] ? open : undefined) ??
			(next && find(keyOf(next.slot, next.index)))
		);
	});
	const currentKey = $derived(current && keyOf(current.slot, current.index));

	const refOf = (group: Group, slot: Slot, index: number): SetRef | undefined =>
		group.sets.find((ref) => ref.slot === slot && ref.index === index);

	$effect(() => {
		const key = currentKey;
		void [dockRoom, height];
		void tick().then(() => {
			if (!key) {
				finishButton?.scrollIntoView({ block: 'nearest' });
				return;
			}
			const chip = overview?.querySelector<HTMLElement>(`[data-set="${key}"]`);
			chip?.closest('article')?.scrollIntoView({ block: 'nearest' });
			chip?.scrollIntoView({ block: 'nearest' });
		});
	});

	function load({ slot, index }: SetRef) {
		const key = keyOf(slot, index);
		if (slot.logged[index]) {
			if (app.editing !== key) editSet(slot, index);
		} else cancelEdit();
		picked = key;
	}

	const keepFocus = (event: MouseEvent) => event.preventDefault();

	function short(weight: number | undefined, reps: number, timed: boolean) {
		return `${weight ?? 'BW'}×${reps}${timed ? 's' : ''}`;
	}

	function swapped(slot: Slot) {
		const old: Record<string, number[]> = {};
		slot.logged.forEach((set, index) => {
			if (set && set.exerciseId !== slot.rx.exerciseId) (old[set.exerciseId] ??= []).push(index);
		});
		return Object.entries(old);
	}
</script>

<svelte:window bind:innerHeight={height} />

<div bind:this={overview} style:--room="{dockRoom}px">
	{#each groups() as group (group.id)}
		<section>
			{#if group.slots.length > 1}<p class="label tag">Superset</p>{/if}
			{#each group.slots as slot (slot.id)}
				{@const exercise = exerciseOf(slot.rx.exerciseId)}
				{@const note = app.exerciseNotes[exercise.id]}
				<article>
					<div class="head">
						<div class="info">
							<h2>{exercise.name}</h2>
							<p class="plan">
								{slot.rx.sets} × {rangeText(slot.rx, exercise.timed)}{slot.swapped
									? ' · Swapped today'
									: ''}
							</p>
							{#if slot.rx.note}<p>{slot.rx.note}</p>{/if}
							{#if note}<p><span class="label">Exercise Note</span> {note}</p>{/if}
							{#if slot.note}<p><span class="label">Today</span> {slot.note}</p>{/if}
						</div>
						<OverflowMenu
							name={`row-menu:${slot.id}`}
							label="More actions for {exercise.name}"
							items={menu(slot)}
						/>
					</div>
					<ul>
						{#each { length: setCount(slot) }, index (index)}
							{@const ref = refOf(group, slot, index)!}
							{@const key = keyOf(slot, index)}
							{@const logged = slot.logged[index]}
							{@const label = setLabel(group, ref)}
							<li>
								<button
									data-set={key}
									class="chip state-layer"
									class:logged={!!logged}
									class:current={key === currentKey}
									aria-current={key === currentKey ? 'true' : undefined}
									aria-label="Set {label}, {exercise.name}: {logged
										? short(logged.weight, logged.reps, logged.timed)
										: 'empty'}"
									onmousedown={keepFocus}
									onclick={() => load(ref)}
								>
									<span class="no">{label}</span>
									<span class="value">
										{logged ? short(logged.weight, logged.reps, logged.timed) : ''}
									</span>
								</button>
							</li>
						{/each}
					</ul>
					{#each swapped(slot) as [exerciseId, indexes] (exerciseId)}
						<p class="old">
							Set {indexes.map((index) => setLabel(group, refOf(group, slot, index)!)).join(', ')}:
							{exerciseOf(exerciseId).name}
						</p>
					{/each}
				</article>
			{/each}
		</section>
	{/each}
	<div class="finish">
		<button
			bind:this={finishButton}
			class="finish-button state-layer"
			class:complete
			onclick={onfinish}
		>
			Finish
		</button>
	</div>
	<div class="spacer"></div>
</div>

{#if current}
	<VariantCDock
		bind:room={dockRoom}
		group={current.group}
		slot={current.slot}
		index={current.index}
		onlogged={() => (picked = undefined)}
		onclear={() => (picked = keyOf(current.slot, current.index))}
		oncancel={() => (picked = undefined)}
	/>
{/if}

<style>
	section {
		padding: 8px 0 12px;
		border-top: 1px solid var(--line);
	}
	section:first-child {
		border-top: 0;
		padding-top: 0;
	}
	.tag {
		margin: 4px 0 0;
		color: var(--accent);
	}
	article {
		padding-bottom: 4px;
		scroll-margin-bottom: calc(var(--room) + 8px);
	}
	.head {
		display: flex;
		align-items: flex-start;
		gap: 4px;
		margin-right: -12px;
	}
	.info {
		flex: 1;
		min-width: 0;
		padding: 4px 0 8px;
	}
	h2 {
		margin: 0;
		font-size: 16px;
		font-weight: 700;
		line-height: 1.3;
		overflow-wrap: anywhere;
	}
	p {
		margin: 2px 0 0;
		font-size: 14px;
		color: var(--muted);
		overflow-wrap: anywhere;
	}
	.plan {
		font-family: var(--font-num);
		font-size: 13px;
	}
	ul {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.chip {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		width: 100%;
		min-height: 48px;
		border: 1px dashed var(--muted);
		border-radius: var(--radius);
		scroll-margin-bottom: calc(var(--room) + 8px);
	}
	.chip.logged {
		border: 1px solid transparent;
		background: var(--surface);
	}
	.chip.current {
		border: 2px solid var(--accent);
	}
	.no {
		font: 11px var(--font-num);
		color: var(--muted);
	}
	.current .no {
		color: var(--accent);
	}
	.value {
		min-height: 20px;
		font: 600 15px/20px var(--font-num);
		white-space: nowrap;
	}
	.old {
		margin-top: 6px;
		font-size: 13px;
	}
	.finish {
		padding-top: 12px;
		border-top: 1px solid var(--line);
	}
	.finish-button {
		width: 100%;
		min-height: 56px;
		border-radius: var(--radius);
		border: 1px solid var(--accent);
		color: var(--accent);
		font-weight: 700;
		scroll-margin-bottom: calc(var(--room) + 8px);
	}
	.finish-button.complete {
		background: var(--accent);
		color: var(--accent-ink);
	}
	.spacer {
		height: var(--room);
	}
</style>
