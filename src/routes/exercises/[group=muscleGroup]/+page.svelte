<script lang="ts">
	import { page } from '$app/state';
	import SectionedList from '#lib/exercises/SectionedList.svelte';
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

	const group = $derived(muscleGroupOfSlug(page.params.group ?? ''));
	const count = $derived(group ? countByMuscleGroup($all ?? [])[group] : 0);
	const onPage = (exercise: Exercise) =>
		!exercise.archived &&
		!!exercise.primaryMuscle &&
		muscleGroupOf(exercise.primaryMuscle) === group;
	const sections = $derived(
		$all && group
			? byPrimaryMuscle($all, group).map(([muscle, list]) => [muscleName(muscle), list] as const)
			: []
	);
	const heading = (name: string, list: readonly Exercise[]) => `${name} · ${list.length}`;
</script>

<ExerciseSearch exercises={$all} {onPage} title={group ?? ''} subtitle="Muscle Group" back>
	{#if $all && group}
		<p class="lead">{exerciseCount(count)}</p>
		<SectionedList {sections} {heading} muscle={false} />
	{/if}
</ExerciseSearch>
