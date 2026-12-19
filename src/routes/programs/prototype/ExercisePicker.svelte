<!--
	PROTOTYPE (issue #12): pick Exercises for a Workout Day, in the shared full-screen search
	view (chips-and-search.md rule 10). Two ways in:
	- You know it: type "squat" or "bench". Every word must appear, in any order.
	- You browse: with no text, pick a Muscle Group, as on the Exercises page. That is a step
	  of its own: Back returns to the Muscle Groups.
	Results are grouped by equipment (Barbell, Dumbbell, Machine…); filter chips narrow them to
	one. A tap adds the Exercise to the Workout Day at once; a second tap takes it out. The
	checkbox shows what this visit added. ← or Back closes it.
	Equipment is guessed from the name here; a real version needs an Equipment field.
-->
<script lang="ts">
	import SearchView from '#lib/components/SearchView.svelte';
	import { MUSCLE_GROUPS, type MuscleGroupName } from '#lib/exercises/muscles.js';
	import { closeSheet, isSheetOpen, openSheet } from '#lib/navigation/navigation.js';
	import {
		EQUIPMENT,
		exercises,
		addPrescription,
		removePrescription,
		snack,
		type ProtoExercise,
		type WorkoutDay
	} from './data.svelte.js';

	let { day }: { day: WorkoutDay } = $props();

	let query = $state('');
	let group = $state<MuscleGroupName | null>(null);
	let only = $state<string | null>(null);
	/** Exercise id → the id of the Prescription this visit added for it. */
	let added = $state<Record<string, string>>({});
	const count = $derived(Object.keys(added).length);

	// Back from the Muscle Group step lands on the Muscle Groups.
	$effect(() => {
		if (!isSheetOpen('proto-pick-group')) group = null;
	});

	const words = $derived(query.trim().toLowerCase().split(/\s+/).filter(Boolean));
	const browsing = $derived(!words.length && !group);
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
	const shown = $derived(only ? byEquipment.filter((g) => g.name === only) : byEquipment);

	function pickGroup(name: MuscleGroupName) {
		group = name;
		only = null;
		void openSheet('proto-pick-group');
	}

	function toggle(id: string) {
		const prescriptionId = added[id];
		if (prescriptionId) {
			const i = day.items.findIndex((p) => p.id === prescriptionId);
			if (i >= 0) removePrescription(day, i);
			delete added[id];
		} else {
			added[id] = addPrescription(day, id).id;
		}
	}

	/** The name with the searched words in bold. */
	function marked(e: ProtoExercise): { text: string; hit: boolean }[] {
		if (!words.length) return [{ text: e.name, hit: false }];
		const re = new RegExp(
			`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`,
			'gi'
		);
		return e.name
			.split(re)
			.filter(Boolean)
			.map((text) => ({ text, hit: words.includes(text.toLowerCase()) }));
	}
</script>

<SearchView
	hint={group ? `Search ${group} Exercises` : 'Search Exercises'}
	bind:query
	onclose={() => void closeSheet()}
>
	<p class="label lead" aria-live="polite">
		{day.name}{count ? ` · ${count} added` : ''}{group ? ` · ${group}` : ''}
	</p>
	{#if browsing}
		{#each MUSCLE_GROUPS as g (g.name)}
			<button class="grp" onclick={() => pickGroup(g.name)}>
				{g.name}<span class="n">{exercises.filter((e) => e.group === g.name).length}</span>
			</button>
		{/each}
	{:else}
		{#if byEquipment.length > 1}
			<div class="chips" role="group" aria-label="Equipment">
				{#each byEquipment as g (g.name)}
					<button
						class:on={only === g.name}
						aria-pressed={only === g.name}
						onclick={() => (only = only === g.name ? null : g.name)}
					>
						<span class="pill">
							{#if only === g.name}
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
				<h2 class="label eq" id="eq-{g.name}">{g.name}</h2>
				{#each g.items as e (e.id)}
					<label class="row">
						<span class="name" class:searching={words.length > 0}>
							{#each marked(e) as part, k (k)}{#if part.hit}<b>
										{part.text}
									</b>{:else}{part.text}{/if}{/each}
							{#if e.timed}<span class="support">Timed</span>{/if}
						</span>
						<input type="checkbox" checked={!!added[e.id]} onchange={() => toggle(e.id)} />
					</label>
				{/each}
			</section>
		{/each}
		{#if !found.length}
			<p class="none">No Exercises match</p>
			<button
				class="text-btn"
				onclick={() =>
					snack('PROTOTYPE: this opens Add Exercise with the name filled in, as on Exercises.')}
			>
				Add “{query.trim()}”
			</button>
		{/if}
	{/if}
</SearchView>

<style>
	.lead {
		margin: 8px 0 4px;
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
		font: 400 14px var(--font-num);
		color: var(--muted);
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
	/* A list subheader, as the Muscle Groups in the Exercise dialog. */
	.eq {
		margin: 20px 0 2px;
		color: var(--accent);
	}
	.row {
		display: flex;
		align-items: center;
		gap: 16px;
		min-height: 56px;
		padding: 8px 0;
		cursor: pointer;
	}
	.row + .row {
		border-top: 1px solid var(--line);
	}
	.name {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		font-size: 17px;
		overflow-wrap: anywhere;
	}
	.name.searching {
		color: var(--muted);
	}
	.name b {
		color: var(--ink);
		font-weight: 600;
	}
	.support {
		font-size: 14px;
		color: var(--muted);
	}
	/* The checkbox of the Exercise dialog: the control alone shows the choice. */
	input {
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
	input:checked {
		border-color: var(--accent);
		background: var(--accent);
	}
	input:checked::after {
		content: '';
		width: 5px;
		height: 10px;
		margin-top: -2px;
		border: solid var(--accent-ink);
		border-width: 0 2px 2px 0;
		transform: rotate(45deg);
	}
	.none {
		margin: 28px 0 8px;
		font-size: 20px;
		font-weight: 700;
	}
	.text-btn {
		min-height: 48px;
		padding: 0 12px;
		margin-left: -12px;
		color: var(--accent);
		font-size: 14px;
		font-weight: 500;
	}
</style>
