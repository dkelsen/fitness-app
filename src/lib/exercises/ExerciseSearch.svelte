<!--
	A page of Exercises with the "Search or add Exercises…" field docked at the thumb. With nothing
	typed it shows the page's own content. Typing searches every Exercise by name
	(abbreviations, prefixes, one typo), best first: the page's own matches, then the others
	not Archived ("Elsewhere"), then Archived ones. Unless an Exercise has the typed name, the
	top row adds it: it opens the add dialog, and after save the new Exercise's page opens.
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { Snippet } from 'svelte';
	import { deviceExercises } from '#lib/device-store.js';
	import { closeSheet, isSheetOpen, openSheet } from '#lib/navigation/navigation.js';
	import ExerciseDialog from './ExerciseDialog.svelte';
	import ExerciseRow from './ExerciseRow.svelte';
	import { normalizeName, sameName, type Exercise, type ExerciseDraft } from './exercises.js';
	import { searchInList } from './search.js';

	let {
		exercises,
		onPage,
		canAdd = true,
		children
	}: {
		/** Every Exercise on the Device. */
		exercises: readonly Exercise[];
		/** Whether the page lists `exercise`. */
		onPage: (exercise: Exercise) => boolean;
		/** Whether the field may add an Exercise. */
		canAdd?: boolean;
		/** The page's own content, shown while nothing is typed. */
		children: Snippet;
	} = $props();

	let query = $state('');
	let draftName = $state('');

	const q = $derived(normalizeName(query));
	const results = $derived(searchInList(exercises, q, onPage));
	const exists = $derived(!!q && !!sameName(q, exercises));

	function startAdding() {
		draftName = q;
		void openSheet('exercise-add');
	}

	async function add(draft: ExerciseDraft) {
		const result = await (await deviceExercises()).add(draft);
		if (!result.ok) return result.problem;
		await closeSheet();
		query = '';
		await goto(resolve('/exercises/[id]', { id: result.id }));
	}

	/** "Already have it?": leaves the add dialog for that Exercise's page. */
	async function open(exercise: Exercise) {
		await closeSheet();
		await goto(resolve('/exercises/[id]', { id: exercise.id }));
	}
</script>

<div class="page">
	<main>
		{#if q}
			{#if canAdd && !exists}
				<button class="addrow" onclick={startAdding}>+ Add “{q}” as a new Exercise</button>
			{/if}
			<div class="label sec">{results.here.length} found</div>
			{#if results.here.length}
				<section aria-label="On this page">
					{#each results.here as exercise (exercise.id)}
						<ExerciseRow {exercise} dim={exercise.archived} />
					{/each}
				</section>
			{/if}
			{#if results.elsewhere.length}
				<section aria-label="Elsewhere">
					<div class="label sec">Elsewhere</div>
					{#each results.elsewhere as exercise (exercise.id)}<ExerciseRow {exercise} />{/each}
				</section>
			{/if}
			{#if results.archived.length}
				<section aria-label="Archived">
					<div class="label sec">Archived</div>
					{#each results.archived as exercise (exercise.id)}<ExerciseRow {exercise} dim />{/each}
				</section>
			{/if}
		{:else}
			{@render children()}
		{/if}
	</main>

	<div class="dock" data-dock>
		<input
			type="search"
			aria-label={canAdd ? 'Search or add Exercises' : 'Search Exercises'}
			placeholder={canAdd ? 'Search or add Exercises…' : 'Search Exercises…'}
			bind:value={query}
		/>
	</div>
</div>

{#if isSheetOpen('exercise-add')}
	<ExerciseDialog {draftName} {exercises} onsave={add} onopen={open} />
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
