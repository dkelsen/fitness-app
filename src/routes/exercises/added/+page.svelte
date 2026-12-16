<!--
	Added by you: the Exercises that are not starter Exercises, A–Z, grouped by first letter.
	A filter only: the rows look the same as in All Exercises.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import { deviceExercises } from '#lib/device-store.js';
	import { addedByYou, exerciseCount } from '#lib/exercises/browse.js';
	import type { Exercise } from '#lib/exercises/exercises.js';
	import LetteredList from '#lib/exercises/LetteredList.svelte';

	let all = $state<Readable<Exercise[] | undefined>>();

	onMount(async () => {
		all = (await deviceExercises()).live();
	});

	const added = $derived(addedByYou($all ?? []));
</script>

<main>
	<div class="label">Exercises</div>
	<h1 class="title">Added by you</h1>
	<p class="lead">{exerciseCount(added.length)}</p>
	<LetteredList exercises={added} />
</main>

<style>
	main {
		padding: 24px 20px 20px;
	}
</style>
