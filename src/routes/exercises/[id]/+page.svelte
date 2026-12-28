<script lang="ts">
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import Icon from '#lib/components/Icon.svelte';
	import IconButton from '#lib/components/IconButton.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import { deviceExercises } from '#lib/device-store.js';
	import Sheet from '#lib/components/Sheet.svelte';
	import { app, booted } from '../../lifting/prototype/state.svelte.js';
	import ExerciseDialog from '#lib/exercises/ExerciseDialog.svelte';
	import {
		loggedAs,
		type Exercise,
		type ExerciseDraft,
		type ExerciseLibrary
	} from '#lib/exercises/exercises.js';
	import { muscleGroupOf, muscleName } from '#lib/exercises/muscles.js';
	import { closeSheet, isSheetOpen, openSheet } from '#lib/navigation/navigation.js';
	import { back } from '#lib/navigation/browser-history.js';
	import { ACTION_ICONS, EDIT_ICON, itemAction } from '#lib/exercises/item-action.js';

	// PROTOTYPE: ?note=none has no Exercise Note, ?note=card shows version 2d.
	const variant = new URLSearchParams(location.search).get('note');

	let library = $state<ExerciseLibrary>();
	let all = $state<Readable<Exercise[] | undefined>>();
	let loggedAsFixed = $state(false);

	onMount(async () => {
		await booted;
		if (variant === 'none') app.exerciseNotes[page.params.id!] = '';
		library = await deviceExercises();
		all = library.live();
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

	const note = $derived(app.exerciseNotes[page.params.id!] ?? '');
	let draft = $state('');

	function editNote() {
		draft = note;
		void openSheet('lifting:exercise-note');
	}

	async function saveNote() {
		app.exerciseNotes[page.params.id!] = draft.trim();
		await closeSheet();
	}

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

	async function save(
		id: string,
		draft: ExerciseDraft,
		written: string
	): Promise<string | undefined> {
		const result = await library?.edit(id, draft);
		if (!result) return 'The Exercises are not ready yet.';
		if (!result.ok) return result.problem;
		app.exerciseNotes[id] = written;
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
			<dd>
				{exercise.secondaryMuscles.map(muscleName).join(' · ') || 'None'}
			</dd>
			{#if variant !== 'card'}
				<dt class="label">Exercise Note</dt>
				<dd class="note">{note || 'None'}</dd>
			{/if}
		</dl>
		{#if variant === 'card'}
			<button class="card state-layer" onclick={editNote}>
				<span class="text">
					<span class="label">Exercise Note</span>
					<span class="note" class:none={!note}>{note || 'Add Exercise Note'}</span>
				</span>
				<Icon icon={EDIT_ICON} size={20} />
			</button>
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
		{note}
		onsave={(draft: ExerciseDraft, written: string) => save(editing.id, draft, written)}
	/>
{/if}

{#if exercise && isSheetOpen('lifting:exercise-note')}
	<Sheet name="lifting:exercise-note" label="Exercise Note, {exercise.name}">
		<h2>{exercise.name}</h2>
		<div class="text-field">
			<label class="label" for="note">Exercise Note</label>
			<textarea id="note" class="edit" rows="3" bind:value={draft} enterkeyhint="enter"></textarea>
		</div>
		<button class="save filled state-layer" onclick={() => void saveNote()}>Save</button>
	</Sheet>
{/if}

<style>
	.note {
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	.card {
		position: relative;
		display: flex;
		align-items: flex-start;
		gap: 12px;
		width: 100%;
		margin-top: 24px;
		padding: 16px;
		border-radius: var(--radius);
		background: var(--surface);
		text-align: left;
		color: var(--muted);
	}
	.card :global(svg) {
		position: absolute;
		top: 16px;
		right: 16px;
	}
	.card .text {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 8px;
		min-width: 0;
	}
	.card .note {
		font-size: 17px;
		color: var(--ink);
	}
	.card .note.none {
		color: var(--accent);
	}
	h2 {
		margin: 0 0 16px;
		font-size: 20px;
		line-height: 1.25;
		overflow-wrap: anywhere;
	}
	.text-field textarea.edit {
		field-sizing: content;
		min-height: 104px;
		padding-block: 15px;
		resize: none;
		font-size: 17px;
		line-height: 24px;
	}
	.save {
		width: 100%;
		min-height: 52px;
		margin-top: 24px;
		border-radius: var(--radius);
		background: var(--accent);
		color: var(--accent-ink);
		font-weight: 700;
	}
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
</style>
