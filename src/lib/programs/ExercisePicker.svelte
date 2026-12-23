<script lang="ts">
	import FullScreenDialog from '#lib/components/FullScreenDialog.svelte';
	import { byEquipment, type Equipment } from '#lib/exercises/equipment.js';
	import type { Exercise } from '#lib/exercises/exercises.js';
	import { MUSCLE_GROUPS, type MuscleGroupName } from '#lib/exercises/muscles.js';
	import { tick, untrack } from 'svelte';
	import { giveFocus } from '#lib/components/focus.js';
	import {
		closeSheet,
		closeSheetsFrom,
		isSheetOpen,
		openSheet,
		openSheetName
	} from '#lib/navigation/navigation.js';
	import { isSearching, pickable, pickerRows } from './picker.js';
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
		if (isSheetOpen('exercise-picker-group')) return;
		const left = untrack(() => group);
		group = undefined;
		if (left) moved = true;
		if (left) focusIfLost(`[data-group="${left}"]`);
	});

	$effect(() => {
		void group;
		void picks.query;
		only = undefined;
	});

	let searched = false;

	$effect(() => {
		const typed = picks.query !== '';
		untrack(() => {
			if (typed && !isSheetOpen('exercise-picker-search')) void openSheet('exercise-picker-search');
			else if (!typed && openSheetName() === 'exercise-picker-search') void closeSheet();
		});
	});

	$effect(() => {
		if (isSheetOpen('exercise-picker-search')) searched = true;
		else if (searched) {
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
	const rows = $derived(pickerRows(exercises, { group, query: picks.query, holds, day: day.name }));
	const groups = $derived(byEquipment(rows));
	const on = $derived(groups.some(({ equipment }) => equipment === only) ? only : undefined);
	const shown = $derived(on ? groups.filter(({ equipment }) => equipment === on) : groups);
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
		if (!(await onsave([...picks.ids]))) saving = false;
	}

	function clear() {
		picks.query = '';
		field?.focus();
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
	<div class="search" bind:this={box}>
		<div class="searchbar">
			<svg class="glass" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
				<path d="M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5 20 20" />
			</svg>
			<input
				type="search"
				aria-label={hint}
				placeholder={hint}
				enterkeyhint="search"
				autocomplete="off"
				bind:value={picks.query}
				bind:this={field}
				onkeydown={(event) => event.key === 'Enter' && field?.blur()}
			/>
			{#if picks.query}
				<button class="icon" aria-label="Clear search" onclick={clear}>
					<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
						<path d="M6 6l12 12M18 6 6 18" />
					</svg>
				</button>
			{/if}
		</div>
	</div>
	{#key group}
		<div class="step" class:moved class:deeper={!!group}>
			{#if browsing}
				<div class="groups">
					{#each MUSCLE_GROUPS as muscleGroup (muscleGroup.name)}
						<button
							class="group"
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
				{#if searching}
					<div role="status">
						{#if rows.length}
							<p class="label found">{rows.length} found</p>
						{:else}
							<p class="empty">No Exercise matches “{picks.query.trim()}”</p>
						{/if}
					</div>
				{/if}
				{#if groups.length > 1}
					<div class="chips" role="group" aria-label="Equipment">
						{#each groups as { equipment } (equipment)}
							<button
								class:on={on === equipment}
								aria-pressed={on === equipment}
								onclick={() => (only = on === equipment ? undefined : equipment)}
							>
								<span class="pill">
									{#if on === equipment}
										<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
											<path d="M5 12l5 5L20 7" />
										</svg>
									{/if}
									{equipment}
								</span>
							</button>
						{/each}
					</div>
				{/if}
				{#each shown as { equipment, items }, at (equipment)}
					<section aria-labelledby="equipment-{at}">
						<h3 class="label section" id="equipment-{at}">{equipment} · {items.length}</h3>
						<ul class="rows" aria-label="{equipment} Exercises">
							{#each items as row (row.id)}
								<li>
									<label class="row" class:there={row.there}>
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
			{/if}
		</div>
	{/key}
</FullScreenDialog>

<style>
	.step.moved {
		animation:
			var(--motion-spatial-default) var(--motion-spatial) both step-from-left,
			var(--motion-fade-in-duration) var(--motion-effects) both step-fade-in;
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
		.step.moved.deeper {
			animation: var(--motion-reduced-duration) linear both step-fade-in;
		}
	}
	.search {
		position: sticky;
		top: calc(-1 * var(--dialog-body-top));
		z-index: 1;
		margin: calc(-1 * var(--dialog-body-top)) calc(-1 * var(--page-margin)) 0;
		padding: 16px var(--page-margin) 8px;
		background: var(--bg);
	}
	.searchbar {
		display: flex;
		align-items: center;
		gap: 12px;
		height: 56px;
		padding: 0 4px 0 16px;
		border-radius: 28px;
		background: var(--raised);
	}
	.glass {
		flex: none;
		color: var(--muted);
	}
	.icon {
		flex: none;
		display: grid;
		place-items: center;
		width: 48px;
		height: 48px;
		border-radius: 24px;
		color: var(--ink);
	}
	.searchbar svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.searchbar input {
		flex: 1;
		min-width: 0;
		height: 48px;
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: 0;
		background: none;
		font: 16px var(--font-ui);
		color: var(--ink);
	}
	.searchbar input::placeholder {
		color: var(--muted);
	}
	.searchbar input:focus {
		outline: none;
	}
	.searchbar input::-webkit-search-cancel-button {
		appearance: none;
	}
	.found {
		margin: 20px 0 0;
		color: var(--accent);
	}
	.section {
		margin: 20px 0 0;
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
	.chips button {
		flex: none;
		display: grid;
		align-items: center;
		height: 48px;
	}
	.pill {
		display: flex;
		align-items: center;
		gap: 8px;
		height: 32px;
		padding: 0 16px;
		border: 1px solid var(--line);
		border-radius: 8px;
		font-size: 14px;
		font-weight: 500;
		color: var(--muted);
	}
	.on .pill {
		padding-left: 8px;
		border-color: var(--surface);
		background: var(--surface);
		color: var(--ink);
	}
	.chips svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.chips button:focus-visible {
		outline: none;
	}
	.chips button:focus-visible .pill {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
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
	li + li .row {
		border-top: 1px solid var(--line);
	}
	.row {
		display: flex;
		align-items: center;
		gap: 16px;
		min-height: 56px;
		padding: 12px 0;
		cursor: pointer;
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
	}
	.row input:checked {
		border-color: var(--accent);
		background: var(--accent);
	}
	.row input:checked::after {
		content: '';
		width: 5px;
		height: 10px;
		margin-top: -2px;
		border: solid var(--accent-ink);
		border-width: 0 2px 2px 0;
		transform: rotate(45deg);
	}
	.row.there {
		cursor: default;
	}
	.row.there .name {
		color: var(--muted);
	}
	.row input:disabled {
		opacity: 0.38;
	}
	.empty {
		margin: 0;
		padding: 40px 0 8px;
		text-align: center;
		font-size: 18px;
		font-weight: 700;
	}
</style>
