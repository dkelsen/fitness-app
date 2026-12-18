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
	const onPage = (exercise: Exercise) => !exercise.archived;
</script>

<ExerciseSearch exercises={$all ?? []} {onPage} title="All Exercises" back>
	{#if $all}
		<p class="lead">{exerciseCount(shown.length)}</p>
		<LetteredList exercises={shown} />
	{/if}
</ExerciseSearch>
