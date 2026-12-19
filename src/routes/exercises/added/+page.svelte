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
	const onPage = (exercise: Exercise) => !exercise.archived && !isStarterId(exercise.id);
</script>

<ExerciseSearch exercises={$all ?? []} {onPage} title="Added by you" back>
	{#if $all && added.length}
		<p class="lead">{exerciseCount(added.length)}</p>
		<LetteredList exercises={added} />
	{:else if $all}
		<EmptyCard title="No Exercises added by you" />
	{/if}
</ExerciseSearch>
