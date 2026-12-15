<!--
	Added by you: the Exercises that are not starter Exercises, A–Z, grouped by first letter.
	A filter only: the rows look the same as in All Exercises.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import { deviceExercises } from '#lib/device-store.js';
	import ExerciseRow from '#lib/exercises/ExerciseRow.svelte';
	import { addedByYou } from '#lib/exercises/browse.js';
	import { byFirstLetter, type Exercise } from '#lib/exercises/exercises.js';

	let all = $state<Readable<Exercise[] | undefined>>();

	onMount(async () => {
		all = (await deviceExercises()).live();
	});

	const added = $derived(addedByYou($all ?? []));
</script>

<main>
	<div class="label">Exercises</div>
	<h1 class="title">Added by you</h1>
	<p class="lead">{added.length} Exercise{added.length === 1 ? '' : 's'}</p>
	{#each byFirstLetter(added) as [letter, list] (letter)}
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
