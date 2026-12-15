<!-- One Exercise's page: its Muscles and how a Set of it is logged, and Edit. -->
<script lang="ts">
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import { deviceExercises } from '#lib/device-store.js';
	import AddExerciseSheet from '#lib/exercises/AddExerciseSheet.svelte';
	import type { Exercise, ExerciseDraft } from '#lib/exercises/exercises.js';
	import { muscleGroupOf, muscleName } from '#lib/exercises/muscles.js';
	import { closeSheet, openSheet, openSheetName } from '#lib/navigation/navigation.js';

	let all = $state<Readable<Exercise[] | undefined>>();
	let loggedAsFixed = $state(false);

	onMount(async () => {
		all = (await deviceExercises()).live();
	});

	const exercise = $derived($all?.find((candidate) => candidate.id === page.params.id));
	const others = $derived($all?.filter((candidate) => candidate.id !== page.params.id) ?? []);

	async function startEditing(id: string) {
		loggedAsFixed = await (await deviceExercises()).hasLoggedSets(id);
		await openSheet('exercise-edit');
	}

	async function save(id: string, draft: ExerciseDraft) {
		const result = await (await deviceExercises()).edit(id, draft);
		if (result.ok) await closeSheet();
	}
</script>

<main>
	{#if exercise}
		<div class="label">
			{exercise.primaryMuscle ? muscleGroupOf(exercise.primaryMuscle) : 'Exercise'}{exercise.timed
				? ' · timed'
				: ''}
		</div>
		<h1 class="title">{exercise.name}</h1>
		<dl>
			<dt class="label">Primary muscle</dt>
			<dd>{exercise.primaryMuscle ? muscleName(exercise.primaryMuscle) : '—'}</dd>
			{#if exercise.secondaryMuscles.length}
				<dt class="label">Secondary muscle(s)</dt>
				<dd>{exercise.secondaryMuscles.map(muscleName).join(' · ')}</dd>
			{/if}
			<dt class="label">Logged as</dt>
			<dd>{exercise.timed ? 'Seconds held' : 'Weight × reps'}</dd>
		</dl>
		<div class="actions">
			<button class="edit" onclick={() => startEditing(exercise.id)}>Edit</button>
		</div>
	{:else if $all}
		<h1 class="title">Nothing here</h1>
		<p class="lead">This Exercise is not on this Device.</p>
	{/if}
</main>

{#if exercise && openSheetName() === 'exercise-edit'}
	<AddExerciseSheet
		editing={exercise}
		{loggedAsFixed}
		exercises={others}
		onadd={(draft: ExerciseDraft) => save(exercise.id, draft)}
	/>
{/if}

<style>
	main {
		padding: 24px 20px 20px;
	}
	dl {
		margin: 20px 0 0;
	}
	dt {
		margin-top: 16px;
	}
	dd {
		margin: 4px 0 0;
		font-size: 17px;
	}
	.actions {
		display: flex;
		gap: 8px;
		margin-top: 28px;
	}
	.actions button {
		flex: 1;
		padding: 12px;
		border-radius: var(--radius);
		border: 1px solid var(--line);
	}
	.edit {
		background: var(--surface);
	}
</style>
