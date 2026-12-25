<script lang="ts">
	import EmptyCard from '#lib/components/EmptyCard.svelte';
	import { archivedExercises, exerciseCount } from '#lib/exercises/browse.js';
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

	const archived = $derived(archivedExercises($all ?? []));
	const onPage = (exercise: Exercise) => exercise.archived;
</script>

<ExerciseSearch exercises={$all} {onPage} canAdd={false} title="Archived" back>
	{#if $all && archived.length}
		<p class="lead">{exerciseCount(archived.length)}</p>
		<LetteredList exercises={archived} dim />
	{:else if $all}
		<EmptyCard title="No Archived Exercises" />
	{/if}
</ExerciseSearch>
