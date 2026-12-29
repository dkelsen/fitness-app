<script lang="ts">
	import { refocusWhenLost } from '#lib/components/focus.js';
	import { deviceExercises } from '#lib/device-store.js';
	import { closeSheet, isSheetOpen, openSheet } from '#lib/navigation/navigation.js';
	import NoteDialog from './NoteDialog.svelte';
	import NoteSheet from './NoteSheet.svelte';
	import type { LoggingExercise } from './training.js';

	const TITLE = 'Exercise Note';

	let { exercises }: { exercises: LoggingExercise[] } = $props();

	let opened = $state<LoggingExercise>();
	const exercise = $derived(exercises.find(({ id }) => id === opened?.id) ?? opened);
	let start = $state('');
	let draft = $state('');

	export function read(one: LoggingExercise) {
		opened = one;
		void openSheet('exercise-note');
	}

	export function edit(one: LoggingExercise) {
		opened = one;
		start = draft = one.exerciseNote;
		void openSheet('exercise-note-edit');
	}

	async function editInstead(one: LoggingExercise) {
		await closeSheet();
		edit(one);
	}

	async function save({ id, exerciseId }: LoggingExercise, note: string) {
		const saved = await (await deviceExercises()).saveNote(exerciseId, note);
		if (!saved.ok) return saved.problem;
		await closeSheet();
		const card = () => document.querySelector<HTMLElement>(`[data-card="${CSS.escape(id)}"]`);
		const page = document.querySelector('main');
		if (page) refocusWhenLost(page, () => card()?.querySelector('button'));
	}
</script>

{#if exercise && isSheetOpen('exercise-note')}
	<NoteSheet
		title={TITLE}
		exercise={exercise.exercise}
		note={exercise.exerciseNote}
		onedit={exercise.exerciseArchived ? undefined : () => void editInstead(exercise)}
	/>
{/if}

{#if exercise && isSheetOpen('exercise-note-edit')}
	<NoteDialog
		name="exercise-note-edit"
		title={TITLE}
		exercise={exercise.exercise}
		{start}
		bind:draft
		onsave={(note: string) => save(exercise, note)}
	/>
{/if}
