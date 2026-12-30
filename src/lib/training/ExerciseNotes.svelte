<script lang="ts">
	import { tick } from 'svelte';
	import { refocusPageWhenLost } from '#lib/components/focus.js';
	import { deviceExercises, deviceTraining } from '#lib/device-store.js';
	import { closeEmptySheets, isSheetOpen, openSheet } from '#lib/navigation/navigation.js';
	import CardNote from './CardNote.svelte';
	import { canEditExerciseNote, type NoteAction } from './exercise-menu.js';
	import NoteSheet from './NoteSheet.svelte';
	import { asShownNow } from './opened-exercise.js';
	import type { LoggingExercise, LoggingPlace } from './training.js';

	let {
		place,
		exercises,
		focusTarget
	}: {
		place: LoggingPlace;
		exercises: readonly LoggingExercise[] | undefined;
		focusTarget: (exercise: LoggingExercise) => HTMLElement | null | undefined;
	} = $props();

	type NoteName = 'exercise-note' | 'session-note';

	const NOTE_LAYERS = [
		'exercise-note',
		'exercise-note-edit',
		'session-note',
		'session-note-edit',
		'last-note'
	] as const;

	let cardNote = $state<Record<'read' | 'edit', () => void>>();
	let name = $state<NoteName>('exercise-note');
	let opened = $state<LoggingExercise>();
	const noted = $derived(asShownNow(opened, exercises));

	const actions: Record<NoteAction, () => unknown> = {
		'read-exercise-note': () => openNote('exercise-note', 'read'),
		'add-exercise-note': () => openNote('exercise-note', 'edit'),
		'read-session-note': () => openNote('session-note', 'read'),
		'add-session-note': () => openNote('session-note', 'edit'),
		'read-last-note': () => openSheet('last-note')
	};

	export function start(exercise: LoggingExercise, action: NoteAction) {
		opened = exercise;
		void actions[action]();
	}

	async function openNote(note: NoteName, how: 'read' | 'edit') {
		name = note;
		await tick();
		cardNote?.[how]();
	}

	async function saveExerciseNote(exerciseId: string, note: string) {
		const saved = await (await deviceExercises()).saveNote(exerciseId, note);
		return saved.ok ? undefined : saved.problem;
	}

	async function saveSessionNote(exerciseId: string, note: string) {
		const saved = await (await deviceTraining()).saveSessionNote(place, exerciseId, note);
		return saved.ok ? undefined : saved.problem;
	}

	$effect(() => {
		if (!opened) for (const layer of NOTE_LAYERS) closeEmptySheets({ [layer]: false });
	});

	const openLayer = $derived(NOTE_LAYERS.find((layer) => isSheetOpen(layer)));
	let wasOpen = false;

	$effect(() => {
		const exercise = opened;
		if (wasOpen && !openLayer && exercise) refocusPageWhenLost(() => focusTarget(exercise));
		wasOpen = !!openLayer;
	});
</script>

{#if noted}
	{@const { exerciseId } = noted}
	{@const isSession = name === 'session-note'}
	<CardNote
		bind:this={cardNote}
		{name}
		title={isSession ? 'Session Note' : 'Exercise Note'}
		exercise={noted.exercise}
		note={isSession ? noted.sessionNote : noted.exerciseNote}
		editable={isSession || canEditExerciseNote(noted)}
		onsave={(note: string) =>
			isSession ? saveSessionNote(exerciseId, note) : saveExerciseNote(exerciseId, note)}
	/>
	{#if isSheetOpen('last-note')}
		<NoteSheet
			name="last-note"
			title="Last session's note"
			exercise={noted.exercise}
			note={noted.lastNote}
		/>
	{/if}
{/if}
