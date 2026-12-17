<!--
	Archived: the Archived Exercises, A–Z, grouped by first letter, with dimmed names. Restore one
	with a swipe or its ⋮ menu. Search finds every Exercise, these first. No FAB: this page
	adds none (ExerciseSearch).
-->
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
	/** The Exercises this page lists. */
	const onPage = (exercise: Exercise) => exercise.archived;
</script>

<ExerciseSearch exercises={$all ?? []} {onPage} canAdd={false}>
	{#snippet header()}
		<div class="label">Exercises</div>
		<h1 class="title">Archived</h1>
	{/snippet}
	{#if $all && archived.length}
		<p class="lead">
			{exerciseCount(archived.length)}. Hidden when picking Exercises. Swipe one, or use its ⋮, to
			restore it.
		</p>
		<LetteredList exercises={archived} dim />
	{:else if $all}
		<EmptyCard
			title="No Archived Exercises"
			text="An Exercise you archive shows here. It is hidden when picking Exercises."
		/>
	{/if}
</ExerciseSearch>
