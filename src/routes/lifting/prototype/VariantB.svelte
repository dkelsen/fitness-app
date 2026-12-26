<script lang="ts">
	import { tick, untrack } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import OverflowMenu from '#lib/components/OverflowMenu.svelte';
	import { CHECK_ICON } from '#lib/components/icons.js';
	import { closeSheet, openSheet, openSheetName } from '#lib/navigation/navigation.js';
	import VariantBDock from './VariantBDock.svelte';
	import VariantBSheet from './VariantBSheet.svelte';
	import type { VariantProps } from './variant.js';
	import {
		app,
		cancelEdit,
		clearSet,
		editSet,
		exerciseOf,
		groups,
		keyOf,
		logSet,
		missingSets,
		nextSet,
		rangeText,
		setLabel,
		valueText,
		type Group,
		type SetRef
	} from './state.svelte.js';

	let { menu, onfinish }: VariantProps = $props();

	const all = $derived(groups());
	const holds = (group: Group, key?: string) =>
		group.sets.some((ref) => keyOf(ref.slot, ref.index) === key);
	const isOpen = (ref: SetRef) => !ref.slot.logged[ref.index];
	const doneIn = (group: Group) => group.sets.filter((ref) => !isOpen(ref)).length;
	const namesOf = (group: Group) =>
		group.slots.map((slot) => exerciseOf(slot.rx.exerciseId).name).join(' + ');

	let groupId = $state(
		untrack(() => {
			const next = nextSet();
			const key = next ? keyOf(next.slot, next.index) : app.session?.last;
			return groups().find((group) => holds(group, key))?.id;
		})
	);
	let picked = $state<string>();
	let finished = $state<string>();
	let from = $state<'left' | 'right'>('right');
	let dockHeight = $state(0);
	let dock = $state<{ focusReps: () => void }>();

	const at = $derived(
		Math.max(
			0,
			all.findIndex((group) => group.id === groupId)
		)
	);
	const group = $derived(all[at]);
	const complete = $derived(!missingSets().length);

	const current = $derived.by((): SetRef | undefined => {
		if (!group) return;
		const edited = group.sets.find((ref) => keyOf(ref.slot, ref.index) === app.editing);
		if (edited) return edited;
		const chosen = group.sets.find((ref) => keyOf(ref.slot, ref.index) === picked && isOpen(ref));
		if (chosen) return chosen;
		const next = nextSet();
		if (next && holds(group, keyOf(next.slot, next.index))) return next;
		return group.sets.find(isOpen);
	});
	const currentKey = $derived(current && keyOf(current.slot, current.index));

	const after = $derived.by((): Group | undefined =>
		[...all.slice(at + 1), ...all.slice(0, at)].find((other) => other.sets.some(isOpen))
	);
	const previous = $derived(all.find((other) => other.id === finished));

	function show(id: string, back = false) {
		if (id === group?.id) return;
		const target = all.findIndex((other) => other.id === id);
		from = back || target < at ? 'left' : 'right';
		cancelEdit();
		picked = finished = undefined;
		groupId = id;
		document.getElementById('page-scroll')?.scrollTo({ top: 0 });
	}

	function choose(ref: SetRef) {
		(document.activeElement as HTMLElement | null)?.blur();
		if (ref.slot.logged[ref.index]) {
			editSet(ref.slot, ref.index);
		} else {
			cancelEdit();
			picked = keyOf(ref.slot, ref.index);
		}
	}

	async function log() {
		if (!current) return;
		const correcting = !!app.editing;
		const here = group.id;
		if (!logSet(current.slot, current.index)) {
			dock?.focusReps();
			return;
		}
		(document.activeElement as HTMLElement | null)?.blur();
		picked = finished = undefined;
		await tick();
		if (correcting || group.sets.some(isOpen) || !after) return;
		show(after.id);
		finished = here;
	}

	function clear() {
		if (!current) return;
		const key = keyOf(current.slot, current.index);
		clearSet(current.slot, current.index);
		picked = key;
	}

	async function go(id: string) {
		await closeSheet();
		show(id);
	}

	let touch: { x: number; y: number } | undefined;

	function swipeEnd(event: TouchEvent) {
		if (!touch) return;
		const dx = event.changedTouches[0].clientX - touch.x;
		const dy = event.changedTouches[0].clientY - touch.y;
		touch = undefined;
		if (Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 2) return;
		const other = all[at + (dx < 0 ? 1 : -1)];
		if (other) show(other.id);
	}
</script>

{#if group}
	<div
		class="focus"
		role="presentation"
		style:padding-bottom="{dockHeight}px"
		ontouchstart={(event) => (touch = { x: event.touches[0].clientX, y: event.touches[0].clientY })}
		ontouchend={swipeEnd}
	>
		<nav aria-label="Workout Day">
			<ol>
				{#each all as other, index (other.id)}
					<li>
						<button
							class="step state-layer"
							class:here={other.id === group.id}
							aria-current={other.id === group.id ? 'step' : undefined}
							aria-label="{index + 1}: {namesOf(other)}, {doneIn(other)} of {other.sets
								.length} Sets"
							onclick={() => show(other.id)}
						>
							<span>
								{#if doneIn(other) === other.sets.length}
									<Icon icon={CHECK_ICON} size={16} />
								{:else}
									{index + 1}
								{/if}
							</span>
							<span class="bar" style:--done="{(doneIn(other) / other.sets.length) * 100}%"></span>
						</button>
					</li>
				{/each}
			</ol>
			<button class="finish state-layer" class:complete onclick={onfinish}>Finish</button>
		</nav>

		<button class="where state-layer" onclick={() => void openSheet('lifting:b-day')}>
			<span class="label">
				{at + 1} of {all.length}{group.slots.length > 1 ? ' · Superset' : ''} ▾
			</span>
		</button>

		{#key group.id}
			<div class="page" class:left={from === 'left'}>
				{#if previous}
					<button class="previous state-layer" onclick={() => show(previous.id, true)}>
						<span aria-hidden="true">‹</span>
						<span class="names">{namesOf(previous)}</span>
						<Icon icon={CHECK_ICON} size={16} />
					</button>
				{/if}
				{#each group.slots as slot, letter (slot.id)}
					{@const exercise = exerciseOf(slot.rx.exerciseId)}
					<section class:active={current?.slot === slot}>
						<div class="head">
							<h2>
								{#if group.slots.length > 1}<span class="letter">{'AB'[letter]}</span>{/if}
								{exercise.name}
							</h2>
							<OverflowMenu
								name={`row-menu:${slot.id}`}
								label="More actions for {exercise.name}"
								items={menu(slot)}
							/>
						</div>
						<p class="plan">
							{slot.rx.sets} × {rangeText(slot.rx, exercise.timed)}{slot.swapped
								? ' · Swapped today'
								: ''}
						</p>
						{#if slot.rx.note}<p class="note">{slot.rx.note}</p>{/if}
						{#if app.exerciseNotes[exercise.id]}
							<p class="note">
								<span class="label">Exercise Note</span>
								{app.exerciseNotes[exercise.id]}
							</p>
						{/if}
						{#if slot.note}
							<p class="note"><span class="label">Today</span> {slot.note}</p>
						{/if}
						<div class="sets">
							{#each group.sets.filter((ref) => ref.slot === slot) as ref (ref.index)}
								{@const key = keyOf(slot, ref.index)}
								{@const logged = slot.logged[ref.index]}
								{@const label = setLabel(group, ref)}
								<button
									class="chip state-layer"
									class:now={key === currentKey}
									class:logged
									aria-pressed={key === currentKey}
									aria-label="Set {label}{logged ? `: ${valueText(logged, logged.timed)}` : ''}"
									onclick={() => choose(ref)}
								>
									<span class="no">{label}</span>
									{#if logged}
										<span class="value">
											{logged.weight ?? 'BW'} × {logged.reps}{logged.timed ? ' s' : ''}
										</span>
										{#if logged.exerciseId !== slot.rx.exerciseId}
											<span class="old">{exerciseOf(logged.exerciseId).name}</span>
										{/if}
									{:else}
										<span class="value">–</span>
									{/if}
								</button>
							{/each}
						</div>
					</section>
				{/each}
			</div>
		{/key}
	</div>

	<VariantBDock
		bind:this={dock}
		bind:height={dockHeight}
		{group}
		{current}
		{after}
		onlog={() => void log()}
		onclear={clear}
		onnext={() => after && show(after.id)}
		{onfinish}
	/>
{/if}

{#if openSheetName() === 'lifting:b-day'}
	<VariantBSheet groups={all} current={group.id} onpick={(id: string) => void go(id)} />
{/if}

<style>
	.focus {
		min-height: 60dvh;
		overflow-x: clip;
	}
	nav {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	ol {
		flex: 1;
		min-width: 0;
		display: flex;
		margin: 0;
		padding: 0;
		list-style: none;
		overflow-x: auto;
	}
	li {
		flex: 1 0 44px;
	}
	.step {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 6px;
		width: 100%;
		height: 48px;
		padding: 0 3px;
		border-radius: var(--radius);
		color: var(--muted);
		font: 600 14px var(--font-num);
	}
	.step > span:first-child {
		display: grid;
		place-items: center;
		height: 18px;
	}
	.step.here {
		background: var(--surface);
		color: var(--accent);
	}
	.bar {
		width: 100%;
		height: 4px;
		border-radius: 2px;
		background: linear-gradient(to right, var(--accent) var(--done), var(--line) var(--done));
	}
	.finish {
		min-height: 48px;
		padding: 0 12px;
		border-radius: var(--radius);
		border: 1px solid var(--line);
		color: var(--accent);
		font-weight: 700;
	}
	.finish.complete {
		border-color: var(--accent);
	}
	.where {
		display: flex;
		align-items: center;
		min-height: 48px;
		padding: 0 4px;
		border-radius: var(--radius);
	}
	.page {
		animation: in-right var(--motion-spatial-default) var(--motion-spatial);
	}
	.page.left {
		animation-name: in-left;
	}
	@keyframes in-right {
		from {
			transform: translateX(100%);
		}
	}
	@keyframes in-left {
		from {
			transform: translateX(-100%);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.page,
		.page.left {
			animation: none;
		}
	}
	.previous {
		display: flex;
		align-items: center;
		gap: 8px;
		width: 100%;
		min-height: 48px;
		margin-bottom: 12px;
		padding: 0 12px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		color: var(--accent);
		text-align: left;
	}
	.names {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
		color: var(--ink);
		font-size: 14px;
	}
	section + section {
		margin-top: 16px;
		padding-top: 12px;
		border-top: 1px solid var(--line);
	}
	.head {
		display: flex;
		align-items: flex-start;
		margin-right: -12px;
	}
	h2 {
		flex: 1;
		min-width: 0;
		margin: 8px 0 2px;
		font-size: 24px;
		line-height: 1.2;
		overflow-wrap: anywhere;
	}
	.letter {
		color: var(--accent);
		margin-right: 4px;
	}
	p {
		margin: 2px 0 0;
		font-size: 14px;
		overflow-wrap: anywhere;
	}
	.plan {
		color: var(--muted);
		font-family: var(--font-num);
	}
	.sets {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
		gap: 8px;
		margin-top: 12px;
	}
	.chip {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-width: 0;
		min-height: 56px;
		padding: 4px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
	}
	.chip.logged {
		background: var(--surface);
	}
	.chip.now {
		border-color: var(--accent);
		box-shadow: inset 0 0 0 1px var(--accent);
	}
	.no {
		font: 600 12px var(--font-num);
		color: var(--muted);
	}
	.now .no,
	.logged .no {
		color: var(--accent);
	}
	.value {
		font: 600 15px var(--font-num);
	}
	.old {
		max-width: 100%;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
		font-size: 11px;
		color: var(--muted);
	}
</style>
