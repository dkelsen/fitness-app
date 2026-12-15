<!-- All Exercises: every Exercise that is not Archived, A–Z, grouped by first letter. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import { deviceExercises } from '#lib/device-store.js';
	import { allExercises } from '#lib/exercises/browse.js';
	import ExerciseRow from '#lib/exercises/ExerciseRow.svelte';
	import { byFirstLetter, type Exercise } from '#lib/exercises/exercises.js';

	let all = $state<Readable<Exercise[] | undefined>>();

	onMount(async () => {
		all = (await deviceExercises()).live();
	});

	const shown = $derived(allExercises($all ?? []));
</script>

<main>
	<div class="label">Exercises</div>
	<h1 class="title">All Exercises</h1>
	<p class="lead">{shown.length} Exercise{shown.length === 1 ? '' : 's'}</p>
	{#each byFirstLetter(shown) as [letter, list] (letter)}
		<section aria-label={letter}>
			<div class="label sec">{letter}</div>
			{#each list as exercise (exercise.id)}<ExerciseRow {exercise} />{/each}
		</section>
	{/each}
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
