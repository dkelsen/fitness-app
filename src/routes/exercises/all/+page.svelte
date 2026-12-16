<!-- All Exercises: every Exercise that is not Archived, A–Z, grouped by first letter. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import { deviceExercises } from '#lib/device-store.js';
	import { allExercises, exerciseCount } from '#lib/exercises/browse.js';
	import type { Exercise } from '#lib/exercises/exercises.js';
	import LetteredList from '#lib/exercises/LetteredList.svelte';

	let all = $state<Readable<Exercise[] | undefined>>();

	onMount(async () => {
		all = (await deviceExercises()).live();
	});

	const shown = $derived(allExercises($all ?? []));
</script>

<main>
	<div class="label">Exercises</div>
	<h1 class="title">All Exercises</h1>
	<p class="lead">{exerciseCount(shown.length)}</p>
	<LetteredList exercises={shown} />
</main>

<style>
	main {
		padding: 24px 20px 20px;
	}
</style>
