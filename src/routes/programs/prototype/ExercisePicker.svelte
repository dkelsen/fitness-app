<!--
	PROTOTYPE (issue #12): pick Exercises for a Workout Day. Two ways in:
	- You know it: type "squat" or "bench". Results are grouped by equipment (Barbell,
	  Dumbbell, Machine…), and the chips narrow to one, so "Dumbbell Incline" is easy to spot.
	- You browse: with no search, pick a Muscle Group like on the Exercises page, then the
	  same equipment groups and chips.
	Tap to add, tap again to take it back out. There is no Done: like any sheet that is not
	full height, it closes with a tap outside, a swipe down, or Back. It opens at half
	height; drag it up, tap the handle or tap the search to see more. Every word of the search must appear, in any
	order ("incline dumbbell" finds "Dumbbell Incline Bench Press").
	Equipment is guessed from the name here; a real version needs an Equipment field.
-->
<script lang="ts">
	import Sheet from '#lib/components/Sheet.svelte';
	import { MUSCLE_GROUPS, type MuscleGroupName } from '#lib/exercises/muscles.js';
	import {
		EQUIPMENT,
		exercises,
		addPrescription,
		removePrescription,
		type ProtoExercise,
		type WorkoutDay
	} from './data.svelte.js';

	let { day }: { day: WorkoutDay } = $props();

	let query = $state('');
	let group = $state<MuscleGroupName | null>(null);
	let only = $state<string | null>(null);
	// Exercise id → id of the Prescription this sheet added for it.
	let added = $state<Record<string, string>>({});
	const count = $derived(Object.keys(added).length);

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

<Sheet label="Add Exercises" expandable>
	<div class="head">
		<div>
			<div class="label">
				Add to {day.name}<span class="count" aria-live="polite">
					{count ? ` · ${count} added` : ''}
				</span>
			</div>
			<h2>
				{#if group && !words.length}
					<button
						class="back"
						aria-label="Back to Muscle Groups"
						onclick={() => ((group = null), (only = null))}
					>
						‹
					</button>
				{/if}
				{group ?? 'Exercises'}
			</h2>
		</div>
	</div>
	<input
		type="search"
		aria-label="Search Exercises"
		placeholder={group ? `Search ${group} Exercises` : 'Search Exercises'}
		bind:value={query}
		oninput={() => (only = null)}
	/>

	<div class="list" class:searching={words.length > 0} data-scroll>
		{#if browsing}
			{#each MUSCLE_GROUPS as g (g.name)}
				<button class="grp" onclick={() => (group = g.name)}>
					{g.name}<span class="n">{exercises.filter((e) => e.group === g.name).length}</span>
				</button>
			{/each}
		{:else}
			{#if byEquipment.length > 1}
				<div class="chips">
					<button class:on={!only} onclick={() => (only = null)}>All {found.length}</button>
					{#each byEquipment as g (g.name)}
						<button
							class:on={only === g.name}
							onclick={() => (only = only === g.name ? null : g.name)}
						>
							{g.name}
							{g.items.length}
						</button>
					{/each}
				</div>
			{/if}
			{#each shown as g (g.name)}
				<div class="label eq">{g.name}</div>
				{#each g.items as e (e.id)}
					<button
						class="row"
						class:on={!!added[e.id]}
						aria-pressed={!!added[e.id]}
						onclick={() => toggle(e.id)}
					>
						<span class="name">
							{#each marked(e) as part, k (k)}{#if part.hit}<b>
										{part.text}
									</b>{:else}{part.text}{/if}{/each}
						</span>
						<span class="side">
							{#if e.timed}<span class="tag">TIMED</span>{/if}
							{#if added[e.id]}<span class="ok">✓</span>{:else}<span class="plus">+</span>{/if}
						</span>
					</button>
				{/each}
			{/each}
			{#if !found.length}
				<p class="none">No match. (Adding a new Exercise from here: same sheet as the library.)</p>
			{/if}
		{/if}
	</div>
</Sheet>

<style>
	.head {
		display: flex;
		justify-content: space-between;
		align-items: end;
		margin-bottom: 12px;
	}
	h2 {
		margin: 2px 0 0;
		font-size: 22px;
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.back {
		width: 48px;
		height: 48px;
		margin: -8px 0 -8px -14px;
		font-size: 26px;
		line-height: 1;
		color: var(--muted);
	}
	.count {
		color: var(--accent);
	}
	input {
		width: 100%;
		padding: 12px;
		border-radius: var(--radius);
		border: 1px solid var(--line);
		background: var(--surface);
		color: var(--ink);
		font: 16px var(--font-ui);
	}
	.list {
		overflow-y: auto;
		margin-top: 8px;
	}
	.grp {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		width: 100%;
		padding: 14px 0;
		font-size: 22px;
		font-weight: 600;
		text-align: left;
	}
	.grp + .grp {
		border-top: 1px solid var(--line);
	}
	.n {
		font: 13px var(--font-num);
		color: var(--muted);
	}
	/* M3 filter chips: a 32px chip to see, a 48px target to tap. The button is the 48px
	   target; the pill is drawn behind its label. 8px between targets. */
	.chips {
		display: flex;
		gap: 8px;
		overflow-x: auto;
		padding: 0 0 4px;
		position: sticky;
		top: 0;
		background: var(--raised);
		z-index: 1;
	}
	.chips button {
		flex: none;
		position: relative;
		isolation: isolate;
		height: 48px;
		padding: 0 12px;
		font-size: 13px;
		color: var(--muted);
	}
	.chips button::before {
		content: '';
		position: absolute;
		inset: 8px 0;
		z-index: -1;
		border: 1px solid var(--line);
		border-radius: 999px;
	}
	.chips button.on {
		color: var(--accent-ink);
	}
	.chips button.on::before {
		background: var(--accent);
		border-color: var(--accent);
	}
	.chips button:focus-visible {
		outline: none;
	}
	.chips button:focus-visible::before {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
	.eq {
		margin-top: 12px;
	}
	.row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 12px;
		width: 100%;
		padding: 11px 0;
		text-align: left;
		border-bottom: 1px solid var(--line);
	}
	.searching .name {
		color: var(--muted);
	}
	.name b {
		color: var(--ink);
		font-weight: 600;
	}
	.row.on .name,
	.row.on .name b {
		color: var(--accent);
	}
	.side {
		flex: none;
		display: flex;
		gap: 8px;
		align-items: center;
		font: 11px var(--font-num);
		color: var(--muted);
	}
	.plus,
	.ok {
		width: 26px;
		height: 26px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		border: 1px solid var(--line);
		font-size: 16px;
	}
	.ok {
		background: var(--accent);
		border-color: var(--accent);
		color: var(--accent-ink);
	}
	.tag {
		border: 1px solid var(--line);
		padding: 1px 4px;
		border-radius: 3px;
	}
	.none {
		color: var(--muted);
	}
</style>
