<!-- A Muscle Group's page: its Exercises under their primary Muscle. Archived ones are left out. -->
<script lang="ts">
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import { deviceExercises } from '#lib/device-store.js';
	import ExerciseRow from '#lib/exercises/ExerciseRow.svelte';
	import { byPrimaryMuscle, countByMuscleGroup } from '#lib/exercises/browse.js';
	import type { Exercise } from '#lib/exercises/exercises.js';
	import { muscleGroupOfSlug, muscleName } from '#lib/exercises/muscles.js';

	let all = $state<Readable<Exercise[] | undefined>>();

	onMount(async () => {
		all = (await deviceExercises()).live();
	});

	// The route's matcher lets only Muscle Group slugs through.
	const group = $derived(muscleGroupOfSlug(page.params.group ?? ''));
	const count = $derived(group ? countByMuscleGroup($all ?? [])[group] : 0);
</script>

<main>
	<div class="label">Muscle Group</div>
	<h1 class="title">{group}</h1>
	{#if $all && group}
		<p class="lead">{count} Exercise{count === 1 ? '' : 's'}</p>
		{#each byPrimaryMuscle($all, group) as [muscle, list] (muscle)}
			<section aria-label={muscleName(muscle)}>
				<div class="label sec">{muscleName(muscle)} · {list.length}</div>
				{#each list as exercise (exercise.id)}<ExerciseRow {exercise} muscle={false} />{/each}
			</section>
		{/each}
	{/if}
</main>

<style>
	main {
		padding: 24px 20px 20px;
	}
	.sec {
		margin-top: 20px;
		color: var(--accent);
	}
</style>
