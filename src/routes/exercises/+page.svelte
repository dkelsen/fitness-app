<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import { deviceExercises } from '#lib/device-store.js';
	import {
		addedByYou,
		allExercises,
		archivedExercises,
		countByMuscleGroup,
		exerciseCount
	} from '#lib/exercises/browse.js';
	import type { Exercise } from '#lib/exercises/exercises.js';
	import ExerciseSearch from '#lib/exercises/ExerciseSearch.svelte';
	import { MUSCLE_GROUPS, muscleGroupSlug } from '#lib/exercises/muscles.js';

	let all = $state<Readable<Exercise[] | undefined>>();

	onMount(async () => {
		all = (await deviceExercises()).live();
	});

	const exercises = $derived($all ?? []);
	const shown = $derived(allExercises(exercises));
	const groupCounts = $derived(countByMuscleGroup(exercises));
	const added = $derived(addedByYou(exercises));
	const archived = $derived(archivedExercises(exercises));
	const onPage = (exercise: Exercise) => !exercise.archived;
</script>

<ExerciseSearch exercises={$all} {onPage} title="Exercises" searchAppBar>
	{#if $all}
		<div class="label">{exerciseCount(shown.length)}</div>
		<div class="big">
			{#each MUSCLE_GROUPS as group (group.name)}
				<a
					class="state-layer"
					href={resolve('/exercises/[group=muscleGroup]', {
						group: muscleGroupSlug(group.name)
					})}
				>
					{group.name}<span class="n">{groupCounts[group.name]}</span>
				</a>
			{/each}
		</div>
		<div class="small">
			<a class="state-layer" href={resolve('/exercises/all')}>
				All Exercises<span class="n">{shown.length}</span>
			</a>
			{#if added.length}
				<a class="state-layer" href={resolve('/exercises/added')}>
					Added by you<span class="n">{added.length}</span>
				</a>
			{/if}
			{#if archived.length}
				<a class="state-layer" href={resolve('/exercises/archived')}>
					Archived<span class="n">{archived.length}</span>
				</a>
			{/if}
		</div>
	{/if}
</ExerciseSearch>

<style>
	.big {
		margin-top: 8px;
	}
	.big a,
	.small a {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		margin-inline: calc(-1 * var(--page-margin));
		padding-inline: var(--page-margin);
		text-decoration: none;
	}
	.big a {
		font-size: 34px;
		font-weight: 700;
		letter-spacing: -0.03em;
		line-height: 39px;
		padding-block: 7px;
		color: var(--ink);
	}
	.big .n {
		font-weight: 600;
		color: var(--accent);
	}
	.small {
		margin-top: 16px;
		padding-top: 12px;
		border-top: 1px solid var(--line);
	}
	.small a {
		align-items: center;
		min-height: 48px;
		font-size: 20px;
		font-weight: 500;
		padding-block: 6px;
		color: var(--muted);
	}
	.n {
		font: 400 14px var(--font-num);
		color: var(--muted);
	}
</style>
