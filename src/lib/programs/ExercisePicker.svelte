<script lang="ts">
	import FullScreenDialog from '#lib/components/FullScreenDialog.svelte';
	import FilterChip from '#lib/components/FilterChip.svelte';
	import SearchBar from '#lib/components/SearchBar.svelte';
	import { comeBackOnScrollUp } from '#lib/components/scroll-back.js';
	import { pressLayer } from '#lib/components/press-layer.js';
	import { byEquipment, type Equipment } from '#lib/exercises/equipment.js';
	import type { Exercise } from '#lib/exercises/exercises.js';
	import { MUSCLE_GROUPS, type MuscleGroupName } from '#lib/exercises/muscles.js';
	import { tick, untrack } from 'svelte';
	import { giveFocus } from '#lib/components/focus.js';
	import {
		closeSheetIfOnTop,
		closeSheetsFrom,
		isSheetOpen,
		openSheet
	} from '#lib/navigation/navigation.js';
	import { isSearching, noMatchLine, pickable, pickerRows } from './picker.js';
	import type { WorkoutDay } from './programs.js';

	let {
		day,
		holds,
		exercises,
		picks = $bindable(),
		onsave
	}: {
		day: WorkoutDay;
		holds: ReadonlySet<string>;
		exercises: readonly Exercise[];
		picks: { query: string; ids: string[] };
		onsave: (ids: string[]) => Promise<boolean>;
	} = $props();

	let group = $state<MuscleGroupName>();
	let only = $state<Equipment>();
	let field = $state<HTMLInputElement>();
	let saving = false;
	let kept = $state<ReadonlySet<string>>();
	const there = $derived(kept ?? holds);

	const dirty = () => !saving && picks.ids.length > 0;

	let box = $state<HTMLElement>();
	let moved = $state(false);

	function focusIfLost(selector: string) {
		void tick().then(() => {
			const now = document.activeElement;
			if (now && now !== document.body && now.isConnected) return;
			const target = box?.closest('[role="dialog"]')?.querySelector<HTMLElement>(selector);
			if (target) giveFocus(target);
		});
	}

	$effect(() => {
		if (isSheetOpen('exercise-picker-group') || untrack(() => kept)) return;
		const left = untrack(() => group);
		group = undefined;
		if (left) moved = true;
		if (left) focusIfLost(`[data-group="${left}"]`);
	});

	$effect(() => {
		void group;
		only = undefined;
	});

	let searched = false;
	let focused = $state(false);

	$effect(() => {
		const active = picks.query !== '' || focused;
		untrack(() => {
			if (saving) return;
			if (active && !isSheetOpen('exercise-picker-search'))
				void openSheet('exercise-picker-search');
			else if (!active) void closeSheetIfOnTop('exercise-picker-search');
		});
	});

	$effect(() => {
		if (isSheetOpen('exercise-picker-search')) searched = true;
		else if (searched && !untrack(() => kept)) {
			searched = false;
			untrack(() => {
				picks.query = '';
				field?.blur();
			});
		}
	});

	const searching = $derived(isSearching(picks.query));
	const browsing = $derived(!searching && !group);
	const hint = $derived(group ? `Search ${group} Exercises` : 'Search Exercises');
	const rows = $derived(
		pickerRows(exercises, { group, query: picks.query, holds: there, day: day.name })
	);
	const groups = $derived(byEquipment(rows));
	const chips = $derived(
		byEquipment(pickerRows(exercises, { group, query: '', holds: there, day: day.name })).map(
			({ equipment }) => equipment
		)
	);
	const on = $derived(chips.includes(only as Equipment) ? only : undefined);
	const shown = $derived(on ? groups.filter(({ equipment }) => equipment === on) : groups);
	const found = $derived(shown.reduce((sum, { items }) => sum + items.length, 0));
	const subtitle = $derived(
		[group, picks.ids.length ? `${picks.ids.length} selected` : undefined]
			.filter(Boolean)
			.join(' · ') || undefined
	);

	async function pickGroup(name: MuscleGroupName) {
		group = name;
		moved = true;
		await openSheet('exercise-picker-group');
		focusIfLost('[aria-label="Back to Muscle Groups"]');
	}

	function toggle(id: string) {
		picks.ids = picks.ids.includes(id)
			? picks.ids.filter((picked) => picked !== id)
			: [...picks.ids, id];
	}

	async function save() {
		if (saving) return;
		saving = true;
		kept = holds;
		if (await onsave([...picks.ids])) return;
		saving = false;
		kept = undefined;
	}
</script>

<FullScreenDialog
	name="exercise-picker"
	title="Add to {day.name}"
	{subtitle}
	{dirty}
	keep={() => {}}
	onsave={save}
	back={group
		? { label: 'Back to Muscle Groups', go: () => void closeSheetsFrom('exercise-picker-group') }
		: undefined}
>
	<div
		class="search"
		bind:this={box}
		{@attach comeBackOnScrollUp}
		onfocusin={(event) => (focused = event.target === field)}
		onfocusout={() => (focused = false)}
	>
		<SearchBar {hint} bind:query={picks.query} bind:field />
	</div>
	{#key group}
		<div class="step" class:moved class:deeper={!!group}>
			{#if browsing}
				<div class="groups">
					{#each MUSCLE_GROUPS as muscleGroup (muscleGroup.name)}
						<button
							class="group state-layer"
							data-group={muscleGroup.name}
							onclick={() => pickGroup(muscleGroup.name)}
						>
							{muscleGroup.name}<span class="count">
								{pickable(exercises, muscleGroup.name).length}
							</span>
						</button>
					{/each}
				</div>
			{:else}
				{#if chips.length > 1}
					<div class="chips" role="group" aria-label="Equipment">
						{#each chips as equipment (equipment)}
							<FilterChip
								label={equipment}
								on={on === equipment}
								onclick={() => (only = on === equipment ? undefined : equipment)}
							/>
						{/each}
					</div>
				{/if}
				{#if searching}
					<div role="status">
						{#if found}
							<p class="lead found">{found} found</p>
						{:else}
							<p class="empty">
								{noMatchLine(picks.query, { chip: on, hidden: rows.length })}
							</p>
						{/if}
					</div>
				{/if}
				{#key on}
					<div class="filtered">
						{#each shown as { equipment, items }, at (equipment)}
							<section aria-labelledby="equipment-{at}">
								<h3 class="label section" id="equipment-{at}">{equipment} · {items.length}</h3>
								<ul class="rows" aria-label="{equipment} Exercises">
									{#each items as row (row.id)}
										<li>
											<label class="row" class:there={row.there} {@attach pressLayer}>
												<span class="text">
													<span class="name" id="pick-name-{row.id}">{row.name}</span>
													<span class="support" id="pick-{row.id}">{row.support}</span>
												</span>
												<input
													type="checkbox"
													aria-labelledby="pick-name-{row.id}"
													aria-describedby="pick-{row.id}"
													checked={row.there || picks.ids.includes(row.id)}
													disabled={row.there}
													onchange={() => toggle(row.id)}
												/>
											</label>
										</li>
									{/each}
								</ul>
							</section>
						{/each}
					</div>
				{/key}
			{/if}
		</div>
	{/key}
</FullScreenDialog>

<style>
	.step.moved {
		animation:
			var(--motion-spatial-default) var(--motion-spatial) both step-from-left,
			var(--motion-effects-duration) var(--motion-effects) both step-fade-in;
	}
	.step.moved.deeper {
		animation-name: step-from-right, step-fade-in;
	}
	@keyframes step-from-right {
		from {
			transform: translateX(var(--page-slide));
		}
	}
	@keyframes step-from-left {
		from {
			transform: translateX(calc(-1 * var(--page-slide)));
		}
	}
	@keyframes step-fade-in {
		from {
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.step.moved,
		.step.moved.deeper,
		.filtered {
			animation: var(--motion-reduced-duration) linear both step-fade-in;
		}
		.search,
		.row::before,
		.row input,
		.row input::after {
			transition: none;
		}
	}
	:global(.full-title) + .search {
		margin-top: 0;
	}
	:global(.body):has(> .search) {
		scroll-padding-top: 88px;
	}
	.search {
		position: sticky;
		top: calc(-1 * var(--dialog-body-top));
		z-index: 1;
		margin: calc(-1 * var(--dialog-body-top)) calc(-1 * var(--page-margin)) 0;
		padding: 16px var(--page-margin) 8px;
		background: var(--bg);
		transition:
			transform var(--motion-spatial-fast) var(--motion-spatial),
			background-color var(--motion-effects-fast-duration) var(--motion-effects-fast);
	}
	.search:global(.pinned) {
		background: var(--surface-container);
	}
	.search:global(.away) {
		transform: translateY(calc(-100% - 1px));
		transition-duration: var(--motion-exit-duration), var(--motion-effects-fast-duration);
		transition-timing-function: var(--motion-exit), var(--motion-effects-fast);
	}
	.filtered {
		animation: var(--motion-effects-duration) var(--motion-effects) both step-fade-in;
	}
	.found {
		margin: 16px 0 0;
	}
	.section {
		margin: 28px 0 0;
		color: var(--accent);
	}
	.chips {
		display: flex;
		gap: 8px;
		overflow-x: auto;
		margin: 0 calc(-1 * var(--page-margin));
		padding: 0 var(--page-margin);
		scrollbar-width: none;
	}
	.groups {
		margin-top: 16px;
	}
	.group {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		width: 100%;
		padding: 7px 0;
		font-size: 34px;
		font-weight: 700;
		letter-spacing: -0.03em;
		line-height: 39px;
		text-align: left;
	}
	.count {
		font: 600 14px var(--font-num);
		color: var(--accent);
	}
	.rows {
		margin: 8px 0 0;
		padding: 0;
		list-style: none;
	}
	li + li {
		border-top: 1px solid var(--line);
	}
	.row {
		position: relative;
		display: flex;
		align-items: center;
		gap: 16px;
		min-height: 72px;
		margin: 0 calc(-1 * var(--page-margin));
		padding: 12px var(--page-margin);
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
	}
	.row::before {
		content: '';
		position: absolute;
		inset: 0;
		background: var(--state-pressed);
		opacity: 0;
		pointer-events: none;
		transition: opacity var(--motion-fade-in-duration) var(--motion-effects);
	}
	.row:global(.pressed)::before {
		opacity: 1;
		transition-duration: var(--motion-effects-fast-duration);
	}
	.text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.name {
		font-size: 17px;
		font-weight: 500;
		overflow-wrap: anywhere;
	}
	.support {
		font-size: 14px;
		color: var(--muted);
	}
	.row input {
		appearance: none;
		flex: none;
		display: grid;
		place-items: center;
		width: 20px;
		height: 20px;
		margin: 0 2px;
		border: 2px solid var(--muted);
		border-radius: 4px;
		cursor: inherit;
		transition:
			background-color var(--motion-effects-fast-duration) var(--motion-effects-fast),
			border-color var(--motion-effects-fast-duration) var(--motion-effects-fast);
	}
	.row input::after {
		content: '';
		width: 5px;
		height: 10px;
		margin-top: -2px;
		border: solid var(--accent-ink);
		border-width: 0 2px 2px 0;
		opacity: 0;
		transform: rotate(45deg) scale(0);
		transition:
			transform var(--motion-spatial-fast) var(--motion-spatial),
			opacity var(--motion-effects-fast-duration) var(--motion-effects-fast);
	}
	.row input:checked {
		border-color: var(--accent);
		background: var(--accent);
	}
	.row input:checked::after {
		opacity: 1;
		transform: rotate(45deg) scale(1);
	}
	.row.there {
		cursor: default;
	}
	.row.there .name {
		color: var(--muted);
	}
	.row input:disabled {
		border-color: var(--dim);
	}
	.row input:checked:disabled {
		background: var(--dim);
	}
	.empty {
		margin: 0;
		padding: 40px 0 8px;
		text-align: center;
		font-size: 18px;
		font-weight: 700;
	}
</style>
