<script lang="ts">
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import IconButton from '#lib/components/IconButton.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import { deviceExercises } from '#lib/device-store.js';
	import ExerciseDialog from '#lib/exercises/ExerciseDialog.svelte';
	import type { Exercise, ExerciseDraft, ExerciseLibrary } from '#lib/exercises/exercises.js';
	import { muscleGroupOf, muscleName } from '#lib/exercises/muscles.js';
	import { closeSheet, isSheetOpen, openSheet } from '#lib/navigation/navigation.js';
	import { back } from '#lib/navigation/browser-history.js';
	import { ACTION_ICONS, itemAction } from '#lib/exercises/item-action.js';

	let library = $state<ExerciseLibrary>();
	let all = $state<Readable<Exercise[] | undefined>>();
	let loggedAsFixed = $state(false);

	onMount(async () => {
		library = await deviceExercises();
		all = library.live();
	});

	const exercise = $derived($all?.find((candidate) => candidate.id === page.params.id));
	const action = $derived(exercise && library && itemAction(library, exercise));

	async function act() {
		if (!action) return;
		if ((await action.run()) && action.kind === 'delete') await back();
	}

	async function startEditing(id: string) {
		if (!library) return;
		loggedAsFixed = await library.hasLoggedSets(id);
		await openSheet('exercise-edit');
	}

	async function save(id: string, draft: ExerciseDraft): Promise<string | undefined> {
		const result = await library?.edit(id, draft);
		if (!result) return 'The Exercises are not ready yet.';
		if (!result.ok) return result.problem;
		await closeSheet();
		return undefined;
	}
</script>

<Scaffold
	title={exercise?.name ?? ($all ? 'Nothing here' : '')}
	subtitle={exercise &&
		(exercise.archived
			? 'Archived'
			: exercise.primaryMuscle
				? muscleGroupOf(exercise.primaryMuscle)
				: 'Exercise')}
	back
	actions={action ? actions : undefined}
>
	{#if exercise}
		<dl>
			<dt class="label">Logged as</dt>
			<dd>{exercise.timed ? 'Seconds held' : 'Weight × reps'}</dd>
			<dt class="label">Primary Muscle</dt>
			<dd>{exercise.primaryMuscle ? muscleName(exercise.primaryMuscle) : '—'}</dd>
			{#if exercise.secondaryMuscles.length}
				<dt class="label">Secondary Muscle(s)</dt>
				<dd>{exercise.secondaryMuscles.map(muscleName).join(' · ')}</dd>
			{/if}
		</dl>
	{:else if $all}
		<p class="lead">This Exercise is not on this Device.</p>
	{/if}
</Scaffold>

{#snippet actions()}
	{#if action}
		{#if action.kind !== 'restore'}
			<IconButton
				label="Edit"
				icon={{ d: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4' }}
				onclick={() => exercise && startEditing(exercise.id)}
			/>
		{/if}
		<span class="action" class:danger={action.kind === 'delete'}>
			<IconButton label={action.label} icon={{ d: ACTION_ICONS[action.kind] }} onclick={act} />
		</span>
	{/if}
{/snippet}

{#if exercise && isSheetOpen('exercise-edit')}
	<ExerciseDialog
		editing={exercise}
		{loggedAsFixed}
		exercises={$all ?? []}
		onsave={(draft: ExerciseDraft) => save(exercise.id, draft)}
	/>
{/if}

<style>
	dl {
		margin: 0;
	}
	dt:not(:first-child) {
		margin-top: 12px;
	}
	dd {
		margin: 4px 0 0;
		font-size: 17px;
	}
	.action {
		display: contents;
	}
	.danger :global(.icon-button) {
		color: var(--danger);
	}
</style>
