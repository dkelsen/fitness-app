<!--
	One Exercise's page: its Muscles and how a Set of it is logged. The top app bar has ←,
	Edit (opens the full-screen edit dialog) and ⋮ with the Exercise's one item action
	(item-action.ts): Delete, Archive or Restore, at once with Undo. After a Delete the page
	goes back. An Archived Exercise has no Edit; restore it first.
-->
<script lang="ts">
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import IconButton from '#lib/components/IconButton.svelte';
	import OverflowMenu from '#lib/components/OverflowMenu.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import { deviceExercises } from '#lib/device-store.js';
	import ExerciseDialog from '#lib/exercises/ExerciseDialog.svelte';
	import type { Exercise, ExerciseDraft, ExerciseLibrary } from '#lib/exercises/exercises.js';
	import { muscleGroupOf, muscleName } from '#lib/exercises/muscles.js';
	import { closeSheet, isSheetOpen, openSheet } from '#lib/navigation/navigation.js';
	import { itemAction } from '#lib/exercises/item-action.js';

	let library = $state<ExerciseLibrary>();
	let all = $state<Readable<Exercise[] | undefined>>();
	let loggedAsFixed = $state(false);

	onMount(async () => {
		library = await deviceExercises();
		all = library.live();
	});

	const exercise = $derived($all?.find((candidate) => candidate.id === page.params.id));
	const action = $derived(exercise && library && itemAction(library, exercise));

	/** Does the item action; after a Delete, leaves the page, which shows nothing any more. */
	async function act() {
		if (!action) return;
		if ((await action.run()) && action.kind === 'delete') history.back();
	}

	const others = $derived($all?.filter((candidate) => candidate.id !== page.params.id) ?? []);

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
		`${exercise.primaryMuscle ? muscleGroupOf(exercise.primaryMuscle) : 'Exercise'}${exercise.timed ? ' · timed' : ''}`}
	back
	actions={action ? actions : undefined}
>
	{#if exercise}
		<dl>
			<dt class="label">Primary Muscle</dt>
			<dd>{exercise.primaryMuscle ? muscleName(exercise.primaryMuscle) : '—'}</dd>
			{#if exercise.secondaryMuscles.length}
				<dt class="label">Secondary Muscle(s)</dt>
				<dd>{exercise.secondaryMuscles.map(muscleName).join(' · ')}</dd>
			{/if}
			<dt class="label">Logged as</dt>
			<dd>{exercise.timed ? 'Seconds held' : 'Weight × reps'}</dd>
		</dl>

		{#if action?.kind === 'restore'}
			<p class="note">Archived: hidden when picking Exercises.</p>
		{/if}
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
		<OverflowMenu
			name="exercise-menu"
			items={[{ label: action.label, danger: action.danger, run: act }]}
		/>
	{/if}
{/snippet}

{#if exercise && isSheetOpen('exercise-edit')}
	<ExerciseDialog
		editing={exercise}
		{loggedAsFixed}
		exercises={others}
		onsave={(draft: ExerciseDraft) => save(exercise.id, draft)}
	/>
{/if}

<style>
	dl {
		margin: 0;
	}
	dt:not(:first-child) {
		margin-top: 16px;
	}
	dd {
		margin: 4px 0 0;
		font-size: 17px;
	}
	.note {
		margin-top: 28px;
		color: var(--muted);
		font-size: 13px;
	}
</style>
