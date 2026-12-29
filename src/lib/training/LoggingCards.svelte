<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { LINK_ICON } from '#lib/components/icons.js';
	import OverflowMenu, { type MenuItem } from '#lib/components/OverflowMenu.svelte';
	import { inSupersets } from '#lib/programs/programs.js';
	import SetBoxes from './SetBoxes.svelte';
	import type { LoggingExercise, LoggingBox } from './training.js';

	let {
		exercises,
		onopen,
		menuOf
	}: {
		exercises: LoggingExercise[];
		onopen: (exercise: LoggingExercise, box: LoggingBox) => void;
		menuOf: (exercise: LoggingExercise) => MenuItem[];
	} = $props();
</script>

{#snippet card(exercise: LoggingExercise)}
	<div class="top">
		<h2><span class="letter">{exercise.label}</span> {exercise.exercise}</h2>
		<OverflowMenu
			name="row-menu:{exercise.id}"
			label="More actions for {exercise.exercise}"
			items={menuOf(exercise)}
		/>
	</div>
	<p class="range">{exercise.range}</p>
	<SetBoxes
		exercise={exercise.exercise}
		boxes={exercise.boxes}
		onopen={(box: LoggingBox) => onopen(exercise, box)}
	/>
{/snippet}

<ul aria-label="Exercises">
	{#each inSupersets(exercises) as group (group[0].id)}
		<li class="card">
			{#if group.length > 1}
				<div role="group" aria-label="Superset">
					{#each group as exercise, at (exercise.id)}
						{#if at}<div class="linked"><Icon icon={LINK_ICON} size={18} /></div>{/if}
						{@render card(exercise)}
					{/each}
				</div>
			{:else}
				{@render card(group[0])}
			{/if}
		</li>
	{/each}
</ul>

<style>
	ul {
		display: flex;
		flex-direction: column;
		gap: 12px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.card {
		padding: 16px;
		border-radius: var(--radius);
		background: var(--surface);
	}
	.top {
		display: flex;
		align-items: flex-start;
		gap: 8px;
		margin: -12px -16px -12px 0;
	}
	h2 {
		flex: 1;
		min-width: 0;
		margin: 12px 0;
		font-size: 17px;
		font-weight: 600;
		line-height: 1.4;
		overflow-wrap: anywhere;
	}
	.letter {
		margin-right: 4px;
		font: 14px var(--font-num);
		color: var(--muted);
	}
	.range {
		margin: 4px 0 10px;
		font-size: 14px;
		color: var(--muted);
	}
	.linked {
		display: flex;
		align-items: center;
		gap: 12px;
		margin: 14px 0;
		color: var(--accent);
	}
	.linked::before,
	.linked::after {
		content: '';
		flex: 1;
		height: 1px;
		background: var(--line);
	}
</style>
