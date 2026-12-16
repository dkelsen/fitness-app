<!--
	One Exercise's page: its Muscles and how a Set of it is logged. Then Edit, and Delete (with
	a confirm) when nothing refers to it, or Archive with a note why when something does. An
	Archived Exercise has only Restore, docked at the thumb; edit it after restoring.
-->
<script lang="ts">
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import MessageSheet from '#lib/components/MessageSheet.svelte';
	import { deviceExercises } from '#lib/device-store.js';
	import AddExerciseSheet from '#lib/exercises/AddExerciseSheet.svelte';
	import type { Exercise, ExerciseDraft, ExerciseLibrary } from '#lib/exercises/exercises.js';
	import { muscleGroupOf, muscleName } from '#lib/exercises/muscles.js';
	import { closeSheet, openSheet, openSheetName } from '#lib/navigation/navigation.js';

	let library = $state<ExerciseLibrary>();
	let all = $state<Readable<Exercise[] | undefined>>();
	let loggedAsFixed = $state(false);

	onMount(async () => {
		library = await deviceExercises();
		all = library.live();
	});

	const exercise = $derived($all?.find((candidate) => candidate.id === page.params.id));
	const action = $derived(exercise && library?.actionFor(exercise));

	/** Deletes after the confirm, then leaves the page, which shows nothing any more. */
	async function confirmDelete(id: string) {
		const result = await library?.remove(id);
		await closeSheet();
		if (result?.ok) history.back();
	}

	const others = $derived($all?.filter((candidate) => candidate.id !== page.params.id) ?? []);

	async function startEditing(id: string) {
		loggedAsFixed = await (await deviceExercises()).hasLoggedSets(id);
		await openSheet('exercise-edit');
	}

	async function save(id: string, draft: ExerciseDraft) {
		const result = await (await deviceExercises()).edit(id, draft);
		if (result.ok) await closeSheet();
	}
</script>

<main>
	{#if exercise}
		<div class="label">
			{exercise.primaryMuscle ? muscleGroupOf(exercise.primaryMuscle) : 'Exercise'}{exercise.timed
				? ' · timed'
				: ''}
		</div>
		<h1 class="title">{exercise.name}</h1>
		<dl>
			<dt class="label">Primary muscle</dt>
			<dd>{exercise.primaryMuscle ? muscleName(exercise.primaryMuscle) : '—'}</dd>
			{#if exercise.secondaryMuscles.length}
				<dt class="label">Secondary muscle(s)</dt>
				<dd>{exercise.secondaryMuscles.map(muscleName).join(' · ')}</dd>
			{/if}
			<dt class="label">Logged as</dt>
			<dd>{exercise.timed ? 'Seconds held' : 'Weight × reps'}</dd>
		</dl>

		{#if action === 'restore'}
			<!-- Archived: the page looks the same; the one action, Restore, docks at the thumb. -->
			<div class="dock">
				<span>Archived<small>Hidden when picking Exercises</small></span>
				<button onclick={() => void library?.restore(exercise.id)}>Restore</button>
			</div>
		{:else if action}
			<div class="actions">
				<button class="edit" onclick={() => startEditing(exercise.id)}>Edit</button>
				{#if action === 'delete'}
					<button onclick={() => void openSheet('exercise-delete')}>Delete</button>
				{:else}
					<button onclick={() => void library?.archive(exercise.id)}>Archive</button>
				{/if}
			</div>
			{#if action === 'archive'}
				<p class="note">
					Used in a Program or a past Session, so it can be archived but not deleted.
				</p>
			{/if}
		{/if}
	{:else if $all}
		<h1 class="title">Nothing here</h1>
		<p class="lead">This Exercise is not on this Device.</p>
	{/if}
</main>

{#if openSheetName() === 'exercise-delete' && exercise}
	<MessageSheet title="Delete {exercise.name}?" text="It is not used anywhere.">
		<button class="btn" onclick={() => void closeSheet()}>Cancel</button>
		<button class="btn danger" onclick={() => void confirmDelete(exercise.id)}>Delete</button>
	</MessageSheet>
{/if}

{#if exercise && openSheetName() === 'exercise-edit'}
	<AddExerciseSheet
		editing={exercise}
		{loggedAsFixed}
		exercises={others}
		onadd={(draft: ExerciseDraft) => save(exercise.id, draft)}
	/>
{/if}

<style>
	main {
		padding: 24px 20px 20px;
	}
	dl {
		margin: 20px 0 0;
	}
	dt {
		margin-top: 16px;
	}
	dd {
		margin: 4px 0 0;
		font-size: 17px;
	}
	.actions {
		display: flex;
		gap: 8px;
		margin-top: 28px;
	}
	.actions button {
		flex: 1;
		padding: 12px;
		border-radius: var(--radius);
		border: 1px solid var(--line);
		color: var(--muted);
	}
	.note {
		color: var(--muted);
		font-size: 13px;
	}
	.dock {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 76px;
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 12px;
		padding: 10px 12px 10px 20px;
		background: var(--bg);
	}
	.dock span {
		display: flex;
		flex-direction: column;
		font-weight: 600;
	}
	.dock small {
		font-size: 13px;
		font-weight: 400;
		color: var(--muted);
	}
	.dock button {
		padding: 12px 28px;
		border-radius: var(--radius);
		background: var(--accent);
		color: var(--bg);
		font-weight: 600;
	}
	.edit {
		background: var(--surface);
		color: var(--ink);
	}
</style>
