<script lang="ts">
	import FastScroll from '#lib/components/FastScroll.svelte';
	import ExerciseRow from './ExerciseRow.svelte';
	import type { Exercise } from './exercises.js';

	let {
		sections,
		heading = (name) => name,
		dim = false,
		muscle = true
	}: {
		sections: readonly (readonly [name: string, list: readonly Exercise[]])[];
		heading?: (name: string, list: readonly Exercise[]) => string;
		dim?: boolean;
		muscle?: boolean;
	} = $props();

	let parts = $state<HTMLElement>();
</script>

<div bind:this={parts}>
	{#each sections as [name, list] (name)}
		<section aria-label={name}>
			<div class="label sec sticky">{heading(name, list)}</div>
			{#each list as exercise (exercise.id)}<ExerciseRow {exercise} {dim} {muscle} />{/each}
		</section>
	{/each}
</div>
<FastScroll list={parts} />

<style>
	.sticky {
		position: sticky;
		top: calc(var(--top-bar-height) + var(--safe-top) + var(--bar-room, 0px));
		z-index: 1;
		margin-top: 20px;
		margin-inline: calc(-1 * var(--page-margin));
		padding: 8px var(--page-margin);
		background: var(--bg);
		transition: top var(--motion-spatial-fast) var(--motion-spatial);
	}
	:global(#page-scroll:has(.away)) .sticky {
		transition-duration: var(--motion-exit-duration);
		transition-timing-function: var(--motion-exit);
	}
	@media (prefers-reduced-motion: reduce) {
		.sticky {
			transition: none;
		}
	}
</style>
