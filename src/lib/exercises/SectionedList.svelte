<script lang="ts">
	import CountedName from '#lib/components/CountedName.svelte';
	import FastScroll from '#lib/components/FastScroll.svelte';
	import ExerciseRow from './ExerciseRow.svelte';
	import { NUMBER_GROUP, type Exercise } from './exercises.js';

	let {
		sections,
		counted = false,
		dim = false,
		muscle = true
	}: {
		sections: readonly (readonly [name: string, list: readonly Exercise[]])[];
		counted?: boolean;
		dim?: boolean;
		muscle?: boolean;
	} = $props();

	let parts = $state<HTMLElement>();
</script>

<div bind:this={parts}>
	{#each sections as [name, list] (name)}
		{@const numbers = name === NUMBER_GROUP}
		{@const spoken = numbers ? 'Numbers' : name}
		<section aria-label={spoken} data-thumb={name}>
			<div class="label sec sticky">
				{#if counted}
					<CountedName {name} count={list.length} />
				{:else if numbers}
					<span aria-hidden="true">{name}</span><span class="visually-hidden">{spoken}</span>
				{:else}
					{name}
				{/if}
			</div>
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
