<!--
	A list of Exercises grouped under the first letter of each name, in the order given.
	Pass `dim` for Archived Exercises.
-->
<script lang="ts">
	import ExerciseRow from './ExerciseRow.svelte';
	import { byFirstLetter, type Exercise } from './exercises.js';

	let { exercises, dim = false }: { exercises: readonly Exercise[]; dim?: boolean } = $props();
</script>

{#each byFirstLetter(exercises) as [letter, list] (letter)}
	<section aria-label={letter}>
		<div class="label sec">{letter}</div>
		{#each list as exercise (exercise.id)}<ExerciseRow {exercise} {dim} />{/each}
	</section>
{/each}

<style>
	.sec {
		margin-top: 20px;
		color: var(--accent);
	}
</style>
