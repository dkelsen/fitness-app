<script lang="ts">
	import ExerciseRow from './ExerciseRow.svelte';
	import { byFirstLetter, type Exercise } from './exercises.js';

	let { exercises, dim = false }: { exercises: readonly Exercise[]; dim?: boolean } = $props();
</script>

{#each byFirstLetter(exercises) as [letter, list] (letter)}
	<section aria-label={letter}>
		<div class="label sec letter">{letter}</div>
		{#each list as exercise (exercise.id)}<ExerciseRow {exercise} {dim} />{/each}
	</section>
{/each}

<style>
	.letter {
		position: sticky;
		top: calc(var(--top-bar-height) + var(--safe-top) + var(--bar-room, 0px));
		z-index: 1;
		margin-top: 20px;
		margin-inline: calc(-1 * var(--page-margin));
		padding: 8px var(--page-margin);
		background: var(--bg);
		transition: top var(--motion-spatial-fast) var(--motion-spatial);
	}
	@media (prefers-reduced-motion: reduce) {
		.letter {
			transition: none;
		}
	}
</style>
