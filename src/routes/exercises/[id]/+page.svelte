<!--
	One Exercise's page: its Muscles and how a Set of it is logged, then Edit. The ⋮ menu
	has Delete and Archive: Delete when nothing refers to the Exercise, Archive (with a note
	why) when something does; the other one shows disabled. Both happen at once, with Undo in
	a snackbar. An Archived Exercise has only Restore, docked at the thumb; edit it after
	restoring.
-->
<script lang="ts">
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import OverflowMenu from '#lib/components/OverflowMenu.svelte';
	import { deviceExercises } from '#lib/device-store.js';
	import ExerciseDialog from '#lib/exercises/ExerciseDialog.svelte';
	import type { Exercise, ExerciseDraft, ExerciseLibrary } from '#lib/exercises/exercises.js';
	import { muscleGroupOf, muscleName } from '#lib/exercises/muscles.js';
	import { closeSheet, isSheetOpen, openSheet } from '#lib/navigation/navigation.js';
	import { showSnackbar } from '#lib/snackbar/snackbar.svelte.js';

	let library = $state<ExerciseLibrary>();
	let all = $state<Readable<Exercise[] | undefined>>();
	let loggedAsFixed = $state(false);

	onMount(async () => {
		library = await deviceExercises();
		all = library.live();
	});

	const exercise = $derived($all?.find((candidate) => candidate.id === page.params.id));
	const action = $derived(exercise && library?.actionFor(exercise));

	/** Undo brings back a deleted or archived Exercise as it was. */
	function undo(id: string, text: string) {
		showSnackbar({ text, action: { label: 'Undo', run: () => library?.restore(id) } });
	}

	/** Deletes at once, then leaves the page, which shows nothing any more. */
	async function remove(target: Exercise) {
		const result = await library?.remove(target.id);
		if (!result?.ok) return;
		undo(target.id, `${target.name} deleted`);
		history.back();
	}

	async function archive(target: Exercise) {
		const result = await library?.archive(target.id);
		if (result?.ok) undo(target.id, `${target.name} archived`);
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

<main>
	{#if exercise}
		<div class="top">
			<div class="label">
				{exercise.primaryMuscle ? muscleGroupOf(exercise.primaryMuscle) : 'Exercise'}{exercise.timed
					? ' · timed'
					: ''}
			</div>
			{#if action && action !== 'restore'}
				<OverflowMenu
					name="exercise-menu"
					items={[
						{ label: 'Archive', disabled: action !== 'archive', run: () => archive(exercise) },
						{
							label: 'Delete',
							danger: true,
							disabled: action !== 'delete',
							run: () => remove(exercise)
						}
					]}
				/>
			{/if}
		</div>
		<h1 class="title">{exercise.name}</h1>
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

		{#if action === 'restore'}
			<!-- Archived: the page looks the same; the one action, Restore, docks at the thumb. -->
			<div class="dock" data-dock>
				<span>Archived<small>Hidden when picking Exercises</small></span>
				<button onclick={() => void library?.restore(exercise.id)}>Restore</button>
			</div>
		{:else if action}
			<div class="actions">
				<button class="edit" onclick={() => startEditing(exercise.id)}>Edit</button>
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

{#if exercise && isSheetOpen('exercise-edit')}
	<ExerciseDialog
		editing={exercise}
		{loggedAsFixed}
		exercises={others}
		onsave={(draft: ExerciseDraft) => save(exercise.id, draft)}
	/>
{/if}

<style>
	main {
		padding: 12px 20px 20px;
	}
	.top {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-right: -12px;
		min-height: 48px;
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
