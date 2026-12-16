<!--
	Archived: the Archived Exercises, A–Z, grouped by first letter, with dimmed names. Open one
	to restore it.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import { deviceExercises } from '#lib/device-store.js';
	import { archivedExercises, exerciseCount } from '#lib/exercises/browse.js';
	import type { Exercise } from '#lib/exercises/exercises.js';
	import LetteredList from '#lib/exercises/LetteredList.svelte';

	let all = $state<Readable<Exercise[] | undefined>>();

	onMount(async () => {
		all = (await deviceExercises()).live();
	});

	const archived = $derived(archivedExercises($all ?? []));
</script>

<main>
	<div class="label">Exercises</div>
	<h1 class="title">Archived</h1>
	<p class="lead">
		{exerciseCount(archived.length)}. Hidden when picking Exercises; open one to restore it.
	</p>
	<LetteredList exercises={archived} dim />
</main>

<style>
	main {
		padding: 24px 20px 20px;
	}
</style>
