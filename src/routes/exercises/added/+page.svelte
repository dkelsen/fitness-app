<!--
	Added by you: the Exercises that are not starter Exercises, A–Z, grouped by first letter.
	A filter only: the rows look the same as in All Exercises. The field searches every
	Exercise, these first (ExerciseSearch).
-->
<script lang="ts">
	import EmptyCard from '#lib/components/EmptyCard.svelte';
	import { addedByYou, exerciseCount, isStarterId } from '#lib/exercises/browse.js';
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

	const added = $derived(addedByYou($all ?? []));
	/** The Exercises this page lists. */
	const onPage = (exercise: Exercise) => !exercise.archived && !isStarterId(exercise.id);
</script>

<ExerciseSearch exercises={$all ?? []} {onPage}>
	<div class="label">Exercises</div>
	<h1 class="title">Added by you</h1>
	{#if $all && added.length}
		<p class="lead">{exerciseCount(added.length)}</p>
		<LetteredList exercises={added} />
	{:else if $all}
		<EmptyCard
			title="No Exercises added by you"
			text="Type a name in the field below, then tap + Add to make your own Exercise."
		/>
	{/if}
</ExerciseSearch>
