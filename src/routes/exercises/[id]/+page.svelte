<!--
	One Exercise's page: its Muscles and how a Set of it is logged. The bar at the top has
	Edit (opens the full-screen edit dialog) and ⋮ with the Exercise's one item action
	(item-action.ts): Delete, Archive or Restore, at once with Undo. After a Delete the page
	goes back. An Archived Exercise has no Edit; restore it first.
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

<main>
	{#if exercise}
		<div class="top">
			<div class="label">
				{exercise.primaryMuscle ? muscleGroupOf(exercise.primaryMuscle) : 'Exercise'}{exercise.timed
					? ' · timed'
					: ''}
			</div>
			{#if action}
				<div class="bar-actions">
					{#if action.kind !== 'restore'}
						<button
							class="icon"
							aria-label="Edit"
							onclick={() => exercise && startEditing(exercise.id)}
						>
							<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
								<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" />
							</svg>
						</button>
					{/if}
					<OverflowMenu
						name="exercise-menu"
						items={[{ label: action.label, danger: action.danger, run: act }]}
					/>
				</div>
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

		{#if action?.kind === 'restore'}
			<p class="note">Archived: hidden when picking Exercises.</p>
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
	.bar-actions {
		display: flex;
	}
	.icon {
		display: grid;
		place-items: center;
		width: 48px;
		height: 48px;
		color: var(--ink);
	}
	.icon svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.note {
		margin-top: 28px;
		color: var(--muted);
		font-size: 13px;
	}
</style>
