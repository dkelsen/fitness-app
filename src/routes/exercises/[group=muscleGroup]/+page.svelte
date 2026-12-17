<!--
	A Muscle Group's page: its Exercises under their primary Muscle. Archived ones are left
	out. Search finds every Exercise, this group's first; the FAB adds one (ExerciseSearch).
-->
<script lang="ts">
	import { page } from '$app/state';
	import ExerciseRow from '#lib/exercises/ExerciseRow.svelte';
	import { byPrimaryMuscle, countByMuscleGroup, exerciseCount } from '#lib/exercises/browse.js';
	import type { Exercise } from '#lib/exercises/exercises.js';
	import { muscleGroupOf, muscleGroupOfSlug, muscleName } from '#lib/exercises/muscles.js';
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import { deviceExercises } from '#lib/device-store.js';
	import ExerciseSearch from '#lib/exercises/ExerciseSearch.svelte';

	let all = $state<Readable<Exercise[] | undefined>>();

	onMount(async () => {
		all = (await deviceExercises()).live();
	});

	// The route's matcher lets only Muscle Group slugs through.
	const group = $derived(muscleGroupOfSlug(page.params.group ?? ''));
	const count = $derived(group ? countByMuscleGroup($all ?? [])[group] : 0);
	/** The Exercises this page lists. */
	const onPage = (exercise: Exercise) =>
		!exercise.archived &&
		!!exercise.primaryMuscle &&
		muscleGroupOf(exercise.primaryMuscle) === group;
</script>

<ExerciseSearch exercises={$all ?? []} {onPage}>
	{#snippet header()}
		<div class="label">Muscle Group</div>
		<h1 class="title">{group}</h1>
	{/snippet}
	{#if $all && group}
		<p class="lead">{exerciseCount(count)}</p>
		{#each byPrimaryMuscle($all, group) as [muscle, list] (muscle)}
			<section aria-label={muscleName(muscle)}>
				<div class="label sec">{muscleName(muscle)} · {list.length}</div>
				{#each list as exercise (exercise.id)}<ExerciseRow {exercise} muscle={false} />{/each}
			</section>
		{/each}
	{/if}
</ExerciseSearch>

<style>
	.sec {
		margin-top: 20px;
		color: var(--accent);
	}
</style>
