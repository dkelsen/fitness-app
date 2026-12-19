<!--
	PROTOTYPE (issue #12): pick Exercises for a Workout Day, then add them all at once. A
	full-screen dialog (dialog-and-full-screen-form.md): ✕, "Add to Push", and "Save" at the top
	right, always on. Under the app bar, a search bar as on the Exercises page. Two ways in:
	- You know it: type "squat" or "bench". Every word must appear, in any order.
	- You browse: with no text, pick a Muscle Group. That is a step of its own: there ✕ becomes
	  ← (the one navigation button), and ← or Back returns to the Muscle Groups, ticks kept.
	An Exercise already in the Workout Day shows checked and disabled ("Chest · In Push"): a
	Workout Day holds an Exercise once.
	Results are grouped by equipment (Barbell, Dumbbell, Machine…); filter chips narrow them to
	one. A tick only stages an Exercise (selection-controls.md rule 8: in a form with Save,
	apply on Save). "Save" adds every ticked Exercise and closes the picker from any step; with
	nothing ticked it just closes. ✕, Esc or Back from the first step with ticks asks "Discard
	changes?". The picks belong to the page, so they live through Back and that question.
	Equipment is guessed from the name here; a real version needs an Equipment field.
-->
<script lang="ts">
	import FullScreenDialog from '#lib/components/FullScreenDialog.svelte';
	import { MUSCLE_GROUPS, type MuscleGroupName } from '#lib/exercises/muscles.js';
	import { closeSheet, isSheetOpen, openSheet } from '#lib/navigation/navigation.js';
	import { EQUIPMENT, exercises, snack, type WorkoutDay } from './data.svelte.js';

	let {
		day,
		picks = $bindable(),
		onadd
	}: {
		day: WorkoutDay;
		/** The search text and the ticked Exercise ids, in tick order (owned by the page). */
		picks: { query: string; ids: string[] };
		/** Adds the ticked Exercises and closes the picker from any step. */
		onadd: (ids: string[]) => void;
	} = $props();

	let group = $state<MuscleGroupName | null>(null);
	let only = $state<string | null>(null);
	let field = $state<HTMLInputElement>();
	/** The Exercises already in the Workout Day: shown ticked, and they can't be added again. */
	const inDay = $derived(new Set(day.items.map((p) => p.exerciseId)));

	/** Set on Save, so the dialog closes without asking. */
	let saved = false;
	const dirty = () => !saved && picks.ids.length > 0;

	// Back from the Muscle Group step lands on the Muscle Groups, with no chip on.
	$effect(() => {
		if (isSheetOpen('proto-pick-group')) return;
		group = null;
		only = null;
	});

	// New text starts with no chip on.
	$effect(() => {
		void picks.query;
		only = null;
	});

	const words = $derived(picks.query.trim().toLowerCase().split(/\s+/).filter(Boolean));
	const browsing = $derived(!words.length && !group);
	const hint = $derived(group ? `Search ${group} Exercises` : 'Search Exercises');
	const found = $derived(
		exercises.filter(
			(e) => (!group || e.group === group) && words.every((w) => e.name.toLowerCase().includes(w))
		)
	);
	const byEquipment = $derived(
		EQUIPMENT.map((name) => ({
			name,
			items: found.filter((e) => e.equipment === name).sort((a, b) => a.name.localeCompare(b.name))
		})).filter((g) => g.items.length)
	);
	/** The chip that is on, if its equipment is still among the results. */
	const on = $derived(byEquipment.some((g) => g.name === only) ? only : null);
	const shown = $derived(on ? byEquipment.filter((g) => g.name === on) : byEquipment);

	function pickGroup(name: MuscleGroupName) {
		group = name;
		only = null;
		void openSheet('proto-pick-group');
	}

	function toggle(id: string) {
		picks.ids = picks.ids.includes(id) ? picks.ids.filter((x) => x !== id) : [...picks.ids, id];
	}

	function add() {
		saved = true;
		onadd([...picks.ids]);
	}

	function clear() {
		picks.query = '';
		field?.focus();
	}
</script>

<FullScreenDialog
	name="proto-pick"
	title="Add to {day.name}"
	subtitle={group ?? undefined}
	{dirty}
	keep={() => {}}
	onsave={add}
	back={group ? { label: 'Back to Muscle Groups', go: () => void closeSheet() } : undefined}
>
	<div class="search">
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
	{#if browsing}
		<div class="groups">
			{#each MUSCLE_GROUPS as g (g.name)}
				<button class="grp" onclick={() => pickGroup(g.name)}>
					{g.name}<span class="n">{exercises.filter((e) => e.group === g.name).length}</span>
				</button>
			{/each}
		</div>
	{:else}
		{#if words.length}
			<div role="status">
				{#if found.length}
					<div class="label sec">{found.length} found</div>
				{:else}
					<p class="empty">No Exercise matches “{picks.query.trim()}”</p>
				{/if}
			</div>
		{/if}
		{#if byEquipment.length > 1}
			<div class="chips" role="group" aria-label="Equipment">
				{#each byEquipment as g (g.name)}
					<button
						class:on={on === g.name}
						aria-pressed={on === g.name}
						onclick={() => (only = on === g.name ? null : g.name)}
					>
						<span class="pill">
							{#if on === g.name}
								<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
									<path d="M5 12l5 5L20 7" />
								</svg>
							{/if}
							{g.name}
						</span>
					</button>
				{/each}
			</div>
		{/if}
		{#each shown as g (g.name)}
			<section aria-labelledby="eq-{g.name}">
				<h2 class="label sec" id="eq-{g.name}">{g.name} · {g.items.length}</h2>
				{#each g.items as e (e.id)}
					{@const there = inDay.has(e.id)}
					<label class="row" class:there>
						<span class="text">
							<span class="name">{e.name}</span>
							<span class="support">{e.muscle}{there ? ` · In ${day.name}` : ''}</span>
						</span>
						<input
							type="checkbox"
							checked={there || picks.ids.includes(e.id)}
							disabled={there}
							onchange={() => toggle(e.id)}
						/>
					</label>
				{/each}
			</section>
		{/each}
		{#if !found.length}
			<button
				class="text-btn"
				onclick={() =>
					snack('PROTOTYPE: this opens Add Exercise with the name filled in, as on Exercises.')}
			>
				Add “{picks.query.trim()}”
			</button>
		{/if}
	{/if}
</FullScreenDialog>

<style>
	/* The search bar of the Exercises page (SearchBar), here a field you type in. It stays
	   under the app bar while the results scroll beneath it (chips-and-search.md rule 11). */
	.search {
		position: sticky;
		top: -20px;
		z-index: 1;
		margin: -20px calc(-1 * var(--page-margin)) 0;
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
	/* The caret shows focus, as in search (SearchView). */
	.searchbar input:focus {
		outline: none;
	}
	.searchbar input::-webkit-search-cancel-button {
		appearance: none;
	}
	.sec {
		margin: 20px 0 0;
		color: var(--accent);
	}
	/* As the Muscle Groups on the Exercises home. */
	.groups {
		margin-top: 16px;
	}
	.grp {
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
	.n {
		font: 600 14px var(--font-num);
		color: var(--accent);
	}
	/* M3 filter chips: a 32px chip to see, a 48px target to tap. One row that scrolls. */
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
	.row {
		display: flex;
		align-items: center;
		gap: 16px;
		min-height: 56px;
		padding: 12px 0;
		cursor: pointer;
	}
	.row + .row {
		border-top: 1px solid var(--line);
	}
	/* As an Exercise row: the name, then its primary Muscle. */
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
	/* The checkbox of the Exercise dialog: the control alone shows the choice. */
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
	/* Already in the Workout Day: a disabled checkbox, as M3 shows it (38% of the colour). */
	.row.there {
		cursor: default;
	}
	.row.there .name {
		color: var(--muted);
	}
	.row input:disabled {
		opacity: 0.38;
	}
	/* The empty state and "Add “…”" of real search (ExerciseSearch). */
	.empty {
		margin: 0;
		padding: 40px 0 8px;
		text-align: center;
		font-size: 18px;
		font-weight: 700;
	}
	.text-btn {
		display: block;
		min-height: 48px;
		margin: 12px auto 0;
		padding: 0 16px;
		border-radius: var(--radius);
		color: var(--accent);
		font-weight: 700;
	}
</style>
