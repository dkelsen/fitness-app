<!-- One Exercise's page: its Muscles and how a Set of it is logged. -->
<script lang="ts">
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import { deviceExercises } from '#lib/device-store.js';
	import type { Exercise } from '#lib/exercises/exercises.js';
	import { muscleGroupOf, muscleName } from '#lib/exercises/muscles.js';

	let all = $state<Readable<Exercise[] | undefined>>();

	onMount(async () => {
		all = (await deviceExercises()).live();
	});

	const exercise = $derived($all?.find((candidate) => candidate.id === page.params.id));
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
	{:else if $all}
		<h1 class="title">Nothing here</h1>
		<p class="lead">This Exercise is not on this Device.</p>
	{/if}
</main>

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
</style>
