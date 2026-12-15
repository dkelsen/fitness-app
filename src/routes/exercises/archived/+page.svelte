<!--
	Archived: the Archived Exercises, A–Z, grouped by first letter, with dimmed names. Open one
	to restore it.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import { deviceExercises } from '#lib/device-store.js';
	import { archivedExercises } from '#lib/exercises/browse.js';
	import ExerciseRow from '#lib/exercises/ExerciseRow.svelte';
	import { byFirstLetter, type Exercise } from '#lib/exercises/exercises.js';

	let all = $state<Readable<Exercise[] | undefined>>();

	onMount(async () => {
		all = (await deviceExercises()).live();
	});

	const archived = $derived(archivedExercises($all ?? []));
</script>

<main>
	<div class="label">Exercises</div>
	<h1 class="title">Archived</h1>
	<p class="lead">
		{archived.length} Exercise{archived.length === 1 ? '' : 's'}. Hidden when picking Exercises;
		open one to restore it.
	</p>
	{#each byFirstLetter(archived) as [letter, list] (letter)}
		<section aria-label={letter}>
			<div class="label sec">{letter}</div>
			{#each list as exercise (exercise.id)}<ExerciseRow {exercise} dim />{/each}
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
