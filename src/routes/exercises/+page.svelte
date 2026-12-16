<!--
	The Exercises page: the count, the six Muscle Groups with their counts, then All
	Exercises, Added by you and Archived (these two only when they hold something), and one
	"Search or add…" field docked at the thumb. Typing searches every Exercise by name (abbreviations, prefixes, one typo), best
	first, Archived ones last. Unless an Exercise has
	the typed name, the top row adds it: it opens the add sheet, and after save the new
	Exercise's page opens.
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import { deviceExercises } from '#lib/device-store.js';
	import AddExerciseSheet from '#lib/exercises/AddExerciseSheet.svelte';
	import {
		addedByYou,
		allExercises,
		archivedExercises,
		countByMuscleGroup
	} from '#lib/exercises/browse.js';
	import ExerciseRow from '#lib/exercises/ExerciseRow.svelte';
	import {
		normalizeName,
		sameName,
		type Exercise,
		type ExerciseDraft
	} from '#lib/exercises/exercises.js';
	import { MUSCLE_GROUPS, muscleGroupSlug } from '#lib/exercises/muscles.js';
	import { searchExercises } from '#lib/exercises/search.js';
	import { closeSheet, openSheet, openSheetName } from '#lib/navigation/navigation.js';

	let all = $state<Readable<Exercise[] | undefined>>();
	let query = $state('');
	let draftName = $state('');

	onMount(async () => {
		all = (await deviceExercises()).live();
	});

	const exercises = $derived($all ?? []);
	const shown = $derived(allExercises(exercises));
	const groupCounts = $derived(countByMuscleGroup(exercises));
	const added = $derived(addedByYou(exercises));
	const archived = $derived(archivedExercises(exercises));
	const q = $derived(normalizeName(query));
	const results = $derived(searchExercises(exercises, q));
	const hits = $derived(results.found);
	const archivedHits = $derived(results.archived);
	const exists = $derived(!!q && !!sameName(q, exercises));
	const plural = (n: number) => `${n} Exercise${n === 1 ? '' : 's'}`;

	function startAdding() {
		draftName = q;
		void openSheet('exercise-add');
	}

	async function add(draft: ExerciseDraft) {
		const result = await (await deviceExercises()).add(draft);
		if (!result.ok) return;
		await closeSheet();
		query = '';
		await goto(resolve('/exercises/[id]', { id: result.id }));
	}

	/** "Already have it?": leaves the add sheet for that Exercise's page. */
	async function open(exercise: Exercise) {
		await closeSheet();
		await goto(resolve('/exercises/[id]', { id: exercise.id }));
	}
</script>

<div class="page">
	<main>
		<h1 class="visually-hidden">Exercises</h1>
		{#if q}
			{#if !exists}
				<button class="addrow" onclick={startAdding}>+ Add “{q}” as a new Exercise</button>
			{/if}
			<div class="label sec">{hits.length} found</div>
			{#each hits as exercise (exercise.id)}<ExerciseRow {exercise} />{/each}
			{#if archivedHits.length}
				<div class="label sec">Archived</div>
				{#each archivedHits as exercise (exercise.id)}<ExerciseRow {exercise} dim />{/each}
			{/if}
		{:else if $all}
			<div class="label">{plural(shown.length)}</div>
			<div class="big">
				{#each MUSCLE_GROUPS as group (group.name)}
					<a
						href={resolve('/exercises/[group=muscleGroup]', {
							group: muscleGroupSlug(group.name)
						})}
					>
						{group.name}<span class="n">{groupCounts[group.name]}</span>
					</a>
				{/each}
			</div>
			<div class="small">
				<a href={resolve('/exercises/all')}>All Exercises<span class="n">{shown.length}</span></a>
				{#if added.length}
					<a href={resolve('/exercises/added')}>
						Added by you<span class="n">{added.length}</span>
					</a>
				{/if}
				{#if archived.length}
					<a href={resolve('/exercises/archived')}>
						Archived<span class="n">{archived.length}</span>
					</a>
				{/if}
			</div>
		{/if}
	</main>

	<div class="dock">
		<input
			type="search"
			aria-label="Search or add"
			placeholder="Search or add…"
			bind:value={query}
		/>
	</div>
</div>

{#if openSheetName() === 'exercise-add'}
	<AddExerciseSheet {draftName} {exercises} onadd={add} onopen={open} />
{/if}

<style>
	.page {
		display: flex;
		flex-direction: column;
		min-height: calc(100dvh - 76px);
	}
	main {
		flex: 1;
		padding: 24px 20px 20px;
	}
	.big {
		margin-top: 8px;
	}
	.big a,
	.small a {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		width: 100%;
		text-decoration: none;
	}
	.big a {
		font-size: 34px;
		font-weight: 700;
		letter-spacing: -0.03em;
		line-height: 1.15;
		padding: 7px 0;
		color: var(--ink);
	}
	.big .n {
		font-weight: 600;
		color: var(--accent);
	}
	.small {
		margin-top: 16px;
		padding-top: 12px;
		border-top: 1px solid var(--line);
	}
	.small a {
		font-size: 20px;
		font-weight: 500;
		padding: 6px 0;
		color: var(--muted);
	}
	.n {
		font: 400 14px var(--font-num);
		color: var(--muted);
	}
	.sec {
		margin-top: 20px;
		color: var(--accent);
	}
	.addrow {
		display: block;
		width: 100%;
		padding: 14px;
		text-align: left;
		border: 1px dashed var(--accent);
		border-radius: var(--radius);
		color: var(--accent);
	}
	.dock {
		position: sticky;
		bottom: 0;
		padding: 10px 12px;
		background: var(--bg);
		border-top: 1px solid var(--line);
	}
	input {
		width: 100%;
		font: 17px var(--font-ui);
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: var(--radius);
		padding: 12px;
	}
	input:focus {
		outline: none;
		border-color: var(--accent);
	}
</style>
