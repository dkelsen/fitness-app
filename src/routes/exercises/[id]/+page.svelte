<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import IconButton from '#lib/components/IconButton.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import { deviceExercises, deviceTraining } from '#lib/device-store.js';
	import ExerciseDialog from '#lib/exercises/ExerciseDialog.svelte';
	import {
		loggedAs,
		type Exercise,
		type ExerciseEdit,
		type ExerciseLibrary
	} from '#lib/exercises/exercises.js';
	import { muscleGroupOf, muscleName } from '#lib/exercises/muscles.js';
	import { closeSheet, isSheetOpen, openSheet } from '#lib/navigation/navigation.js';
	import { back } from '#lib/navigation/browser-history.js';
	import { ACTION_ICONS, EDIT_ICON, itemAction } from '#lib/exercises/item-action.js';
	import type { ExerciseProgress } from '#lib/training/training.js';

	const PROGRESS_ICON = { d: 'M4 4v16h16M7 15l4-5 3 3 5-7' };

	let library = $state<ExerciseLibrary>();
	let all = $state<Readable<Exercise[] | undefined>>();
	let loggedAsFixed = $state(false);
	let progress = $state<Readable<ExerciseProgress | null | undefined>>();

	onMount(async () => {
		library = await deviceExercises();
		all = library.live();
		const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
		progress = (await deviceTraining()).exerciseProgress(page.params.id!, timeZone).live();
	});

	let leaving = $state<Exercise>();
	const live = $derived($all?.find((candidate) => candidate.id === page.params.id));
	const exercise = $derived(leaving ?? live);
	const action = $derived(exercise && library && itemAction(library, exercise));

	let lastEdited = $state<Exercise>();
	$effect(() => {
		if (!isSheetOpen('exercise-edit')) lastEdited = undefined;
		else if (exercise) lastEdited = exercise;
	});
	const editing = $derived(exercise ?? lastEdited);

	async function act() {
		if (!action || leaving) return;
		const deleting = action.kind === 'delete';
		if (deleting) leaving = live;
		const done = await action.run();
		if (done && deleting) await back();
		else leaving = undefined;
	}

	async function startEditing(id: string) {
		if (!library) return;
		loggedAsFixed = await library.hasLoggedSets(id);
		await openSheet('exercise-edit');
	}

	async function save(id: string, draft: ExerciseEdit): Promise<string | undefined> {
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
	accentSubtitle={!!exercise && !exercise.archived && !!exercise.primaryMuscle}
	back
	actions={action ? actions : undefined}
>
	{#if exercise}
		<dl>
			<dt class="label">Logged as</dt>
			<dd>{loggedAs(exercise.timed)}</dd>
			<dt class="label">Primary Muscle</dt>
			<dd>{exercise.primaryMuscle ? muscleName(exercise.primaryMuscle) : '—'}</dd>
			<dt class="label">Secondary Muscles</dt>
			<dd>{exercise.secondaryMuscles.map(muscleName).join(' · ') || 'None'}</dd>
			<dt class="label">Exercise Note</dt>
			<dd class="note">{exercise.note || 'None'}</dd>
		</dl>
	{:else if $all}
		<p class="lead">This Exercise is not on this Device.</p>
	{/if}
</Scaffold>

{#snippet actions()}
	{#if action}
		{#if $progress}
			<IconButton
				label="Progress"
				icon={PROGRESS_ICON}
				onclick={() => exercise && goto(resolve('/progress/[id]', { id: exercise.id }))}
			/>
		{/if}
		{#if action.kind !== 'restore'}
			<IconButton
				label="Edit"
				icon={EDIT_ICON}
				onclick={() => exercise && startEditing(exercise.id)}
			/>
		{/if}
		<IconButton
			label={action.label}
			icon={ACTION_ICONS[action.kind]}
			danger={action.danger}
			onclick={act}
		/>
	{/if}
{/snippet}

{#if editing && isSheetOpen('exercise-edit')}
	<ExerciseDialog
		{editing}
		{loggedAsFixed}
		exercises={$all ?? []}
		onsave={(draft: ExerciseEdit) => save(editing.id, draft)}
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
	.note {
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
</style>
