<!--
	All Exercises: every Exercise that is not Archived, A–Z, grouped by first letter.
	Search finds every Exercise, these first; the FAB adds one (ExerciseSearch).
-->
<script lang="ts">
	import { allExercises, exerciseCount } from '#lib/exercises/browse.js';
	import type { Exercise } from '#lib/exercises/exercises.js';
	import LetteredList from '#lib/exercises/LetteredList.svelte';
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import { deviceExercises } from '#lib/device-store.js';
	import ExerciseSearch from '#lib/exercises/ExerciseSearch.svelte';

	let all = $state<Readable<Exercise[] | undefined>>();

	onMount(async () => {
		all = (await deviceExercises()).live();
	});

	const shown = $derived(allExercises($all ?? []));
	/** The Exercises this page lists. */
	const onPage = (exercise: Exercise) => !exercise.archived;
</script>

<ExerciseSearch exercises={$all ?? []} {onPage}>
	{#snippet header()}
		<div class="label">Exercises</div>
		<h1 class="title">All Exercises</h1>
	{/snippet}
	{#if $all}
		<p class="lead">{exerciseCount(shown.length)}</p>
		<LetteredList exercises={shown} />
	{/if}
</ExerciseSearch>
