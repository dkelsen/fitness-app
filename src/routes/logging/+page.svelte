<script lang="ts">
	import { page } from '$app/state';
	import { onMount, tick } from 'svelte';
	import type { Readable } from 'svelte/store';
	import BasicDialog from '#lib/components/BasicDialog.svelte';
	import { refocusWhenLost } from '#lib/components/focus.js';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import WideButton from '#lib/components/settings/WideButton.svelte';
	import { deviceExercises, deviceTraining } from '#lib/device-store.js';
	import type { Exercise } from '#lib/exercises/exercises.js';
	import { back } from '#lib/navigation/browser-history.js';
	import {
		closeSheet,
		closeSheetIfOnTop,
		closeSheetsFrom,
		isSheetOpen,
		openSheet
	} from '#lib/navigation/navigation.js';
	import { showProblem } from '#lib/problem/problem.svelte.js';
	import ExercisePicker from '#lib/programs/ExercisePicker.svelte';
	import { showSnackbar } from '#lib/snackbar/snackbar.svelte.js';
	import { dropUndoClear, offerUndoClear } from '#lib/training/offer-undo-clear.js';
	import { placeIn } from '#lib/training/cycle-day-address.js';
	import CardNote from '#lib/training/CardNote.svelte';
	import { canEditExerciseNote, type CardAction } from '#lib/training/exercise-menu.js';
	import { finishQuestion } from '#lib/training/finish-question.js';
	import { asShownNow } from '#lib/training/opened-exercise.js';
	import LoggingCards from '#lib/training/LoggingCards.svelte';
	import NoteSheet from '#lib/training/NoteSheet.svelte';
	import LogSet from '#lib/training/LogSet.svelte';
	import type {
		LoggingBox,
		LoggingExercise,
		LoggingPage,
		SetDraft,
		SetPlace,
		Swap,
		TrainingLog
	} from '#lib/training/training.js';

	const place = placeIn(page.url.searchParams);

	let training = $state<TrainingLog>();
	let live = $state<Readable<LoggingPage | null | undefined>>();
	let exercises = $state<Readable<Exercise[] | undefined>>();

	onMount(async () => {
		training = await deviceTraining();
		live = training.logging(place).live();
		exercises = (await deviceExercises()).live();
	});

	let leaving = $state<LoggingPage>();
	const shown = $derived(leaving ?? $live);

	let opened = $state<{ exercise: LoggingExercise; box: LoggingBox }>();

	function open(exercise: LoggingExercise, box: LoggingBox) {
		opened = { exercise, box };
		void openSheet('log-set');
	}

	async function save(log: TrainingLog, draft: SetDraft) {
		const result = await log.log(place, draft);
		if (result.ok) await dropUndoClear(log);
		return result;
	}

	async function clear(log: TrainingLog, exercise: LoggingExercise, set: SetPlace) {
		const result = await log.clear(place, set);
		if (result.ok) {
			offerUndoClear(log, exercise.exercise, result.cleared);
			refocusWhenLost(document.body, () => document.querySelector<HTMLElement>('main'));
		}
		return result;
	}

	let swapping = $state<LoggingExercise>();
	let picks = $state<{ query: string; ids: string[] }>({ query: '', ids: [] });
	const planned = $derived(new Set(shown?.exercises.map(({ exerciseId }) => exerciseId)));

	function startSwap(exercise: LoggingExercise) {
		swapping = exercise;
		picks = { query: '', ids: [] };
		void openSheet('exercise-picker');
	}

	function offerUndoSwap(log: TrainingLog, name: string, swap: Swap) {
		const undo = async () => {
			const undone = await log.undoSwap(place, swap);
			if (undone.ok) return;
			showProblem({ headline: "Couldn't undo", text: undone.problem });
			if (!undone.final) offerUndoSwap(log, name, swap);
		};
		showSnackbar({
			text: `Swapped to ${name}`,
			subject: name,
			action: { label: 'Undo', run: undo }
		});
	}

	async function swapTo([to]: string[]): Promise<boolean> {
		if (!training || !swapping) return false;
		const swap = { prescriptionId: swapping.id, from: swapping.exerciseId, to };
		const name = $exercises?.find(({ id }) => id === to)?.name ?? '';
		const swapped = await training.swap(place, swap);
		if (!swapped.ok) {
			showProblem({ headline: "Couldn't swap", text: swapped.problem });
			return false;
		}
		await closeSheetsFrom('exercise-picker');
		offerUndoSwap(training, name, swap);
		return true;
	}

	let cards = $state<{
		focusTarget: (exercise: LoggingExercise) => HTMLElement | null | undefined;
	}>();
	type NoteName = 'exercise-note' | 'session-note';
	let cardNote = $state<Record<'read' | 'edit', () => void>>();
	let noteName = $state<NoteName>('exercise-note');
	let openedNote = $state<LoggingExercise>();
	const noted = $derived(asShownNow(openedNote, shown?.exercises));

	async function openNote(exercise: LoggingExercise, name: NoteName, how: 'read' | 'edit') {
		openedNote = exercise;
		noteName = name;
		await tick();
		cardNote?.[how]();
	}

	function openLastNote(exercise: LoggingExercise) {
		openedNote = exercise;
		void openSheet('last-note');
	}

	const actions: Record<CardAction, (exercise: LoggingExercise) => unknown> = {
		'read-exercise-note': (exercise) => openNote(exercise, 'exercise-note', 'read'),
		'add-exercise-note': (exercise) => openNote(exercise, 'exercise-note', 'edit'),
		'read-session-note': (exercise) => openNote(exercise, 'session-note', 'read'),
		'add-session-note': (exercise) => openNote(exercise, 'session-note', 'edit'),
		'read-last-note': openLastNote,
		'swap-exercise': startSwap
	};

	async function saveExerciseNote(exerciseId: string, note: string) {
		const saved = await (await deviceExercises()).saveNote(exerciseId, note);
		return saved.ok ? undefined : saved.problem;
	}

	async function saveSessionNote(exerciseId: string, note: string) {
		const saved = await (await deviceTraining()).saveSessionNote(place, exerciseId, note);
		return saved.ok ? undefined : saved.problem;
	}

	const noteLayer = $derived(
		(
			[
				'exercise-note',
				'exercise-note-edit',
				'session-note',
				'session-note-edit',
				'last-note'
			] as const
		).find((name) => isSheetOpen(name))
	);
	let noteWasOpen = false;

	$effect(() => {
		const exercise = openedNote;
		if (noteLayer && !exercise) void closeSheetsFrom(noteLayer);
		if (noteWasOpen && !noteLayer && exercise) {
			refocusWhenLost(
				document.body,
				() => cards?.focusTarget(exercise) ?? document.querySelector<HTMLElement>('main')
			);
		}
		noteWasOpen = !!noteLayer;
	});

	const question = $derived(shown && finishQuestion(shown));

	let sessionToFinish: string | undefined;

	function askToFinish() {
		sessionToFinish = shown?.sessionId;
		if (question) void openSheet('finish');
		else void finish();
	}

	$effect(() => {
		if (shown !== undefined && !question && isSheetOpen('finish')) void closeSheetIfOnTop('finish');
	});

	async function finish() {
		if (!training || !shown || leaving) return;
		leaving = shown;
		const finished = await training.finish(place, sessionToFinish);
		if (!finished.ok) {
			leaving = undefined;
			showProblem({ headline: "Couldn't finish", text: finished.problem });
			return;
		}
		const { name } = leaving;
		showSnackbar({ text: `${name} finished`, subject: name });
		await closeSheetIfOnTop('finish');
		await back();
	}
</script>

<Scaffold
	title={shown?.name ?? (shown === null ? 'Nothing here' : '')}
	subtitleLead={shown ? `Cycle Week ${shown.week}` : undefined}
	subtitle={shown ? `Cycle Day ${shown.day}` : undefined}
	back
>
	{#if shown}
		<LoggingCards
			bind:this={cards}
			exercises={shown.exercises}
			onopen={open}
			onaction={(exercise: LoggingExercise, action: CardAction) => actions[action](exercise)}
		/>
		{#if shown.inProgress}
			<div class="finish">
				<WideButton variant={shown.missing ? 'surface' : 'primary'} onclick={askToFinish}>
					Finish
				</WideButton>
			</div>
		{/if}
	{:else if shown === null}
		<p class="lead">This Cycle Day can't be logged.</p>
	{/if}
</Scaffold>

{#if training && opened && isSheetOpen('log-set')}
	{@const log = training}
	{@const { exercise } = opened}
	<LogSet
		{...opened}
		onlog={(draft: SetDraft) => save(log, draft)}
		onclear={(at: SetPlace) => clear(log, exercise, at)}
	/>
{/if}

{#if shown && swapping && isSheetOpen('exercise-picker')}
	<ExercisePicker
		day={shown}
		holds={planned}
		exercises={$exercises ?? []}
		bind:picks
		onsave={swapTo}
		title="Swap {swapping.exercise}"
		save="Swap"
		single
	/>
{/if}

{#if noted}
	{@const { exerciseId } = noted}
	{@const isSession = noteName === 'session-note'}
	<CardNote
		bind:this={cardNote}
		name={noteName}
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

{#if question && isSheetOpen('finish')}
	<BasicDialog headline={question}>
		<button class="btn" onclick={() => void closeSheet()}>Keep logging</button>
		<button class="btn danger" onclick={() => void finish()}>Finish</button>
	</BasicDialog>
{/if}

<style>
	.finish {
		margin-top: 12px;
	}
</style>
