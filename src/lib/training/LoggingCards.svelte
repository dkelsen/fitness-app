<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { LINK_ICON } from '#lib/components/icons.js';
	import { inSupersets } from '#lib/programs/programs.js';
	import type { LoggingExercise, SetBox } from './training.js';

	let {
		exercises,
		onopen
	}: {
		exercises: LoggingExercise[];
		onopen: (exercise: LoggingExercise, box: SetBox) => void;
	} = $props();
</script>

{#snippet card(exercise: LoggingExercise)}
	<h2><span class="letter">{exercise.label}</span> {exercise.exercise}</h2>
	<p class="range">{exercise.range}</p>
	<div class="boxes" role="group" aria-label={`Sets of ${exercise.exercise}`}>
		{#each exercise.boxes as box (box.number)}
			<button
				class="box state-layer"
				class:logged={box.logged}
				aria-label={`Set ${box.number}, ${box.logged ? box.text : 'not logged'}`}
				onclick={() => onopen(exercise, box)}
			>
				{box.text}
			</button>
		{/each}
	</div>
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
	h2 {
		margin: 0;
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
	.boxes {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
		gap: 8px;
	}
	.box {
		min-width: 0;
		min-height: 48px;
		padding: 4px 0;
		border-radius: var(--radius);
		background-color: var(--bg);
		font: 13px/1.3 var(--font-num);
		color: var(--muted);
	}
	.box:active {
		color: var(--ink);
		background-image: linear-gradient(var(--state-pressed), var(--state-pressed));
	}
	.box.logged {
		background-color: var(--line);
		font-weight: 700;
		color: var(--ink);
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
