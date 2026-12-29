<script lang="ts">
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import BasicDialog from '#lib/components/BasicDialog.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import WideButton from '#lib/components/settings/WideButton.svelte';
	import { deviceExercises, deviceTraining } from '#lib/device-store.js';
	import { back } from '#lib/navigation/browser-history.js';
	import {
		closeSheet,
		closeSheetIfOnTop,
		isSheetOpen,
		openSheet
	} from '#lib/navigation/navigation.js';
	import { showProblem } from '#lib/problem/problem.svelte.js';
	import { showSnackbar } from '#lib/snackbar/snackbar.svelte.js';
	import { placeIn } from '#lib/training/cycle-day-address.js';
	import CardNote from '#lib/training/CardNote.svelte';
	import { canEditExerciseNote, type CardAction } from '#lib/training/exercise-menu.js';
	import { finishQuestion } from '#lib/training/finish-question.js';
	import LoggingCards from '#lib/training/LoggingCards.svelte';
	import LogSet from '#lib/training/LogSet.svelte';
	import type {
		LoggingBox,
		LoggingExercise,
		LoggingPage,
		SetDraft,
		TrainingLog
	} from '#lib/training/training.js';

	const place = placeIn(page.url.searchParams);

	let training = $state<TrainingLog>();
	let live = $state<Readable<LoggingPage | null | undefined>>();

	onMount(async () => {
		training = await deviceTraining();
		live = training.logging(place).live();
	});

	let leaving = $state<LoggingPage>();
	const shown = $derived(leaving ?? $live);

	let opened = $state<{ exercise: LoggingExercise; box: LoggingBox }>();

	function open(exercise: LoggingExercise, box: LoggingBox) {
		opened = { exercise, box };
		void openSheet('log-set');
	}

	let cards = $state<{ keepFocusOn: (exercise: LoggingExercise) => void }>();
	let exerciseNote = $state<Record<'read' | 'edit', () => void>>();
	let openedNote = $state<LoggingExercise>();
	const noted = $derived(
		shown?.exercises.find(({ exerciseId }) => exerciseId === openedNote?.exerciseId) ?? openedNote
	);

	const actions: Record<CardAction, (exercise: LoggingExercise) => void> = {
		'read-exercise-note'(exercise) {
			openedNote = exercise;
			exerciseNote?.read();
		},
		'add-exercise-note'(exercise) {
			openedNote = exercise;
			exerciseNote?.edit();
		}
	};

	async function saveExerciseNote(note: string) {
		if (!openedNote) return;
		const saved = await (await deviceExercises()).saveNote(openedNote.exerciseId, note);
		if (!saved.ok) return saved.problem;
		cards?.keepFocusOn(openedNote);
	}

	const question = $derived(shown && finishQuestion(shown));

	function askToFinish() {
		if (question) void openSheet('finish');
		else void finish();
	}

	$effect(() => {
		if (shown !== undefined && !question && isSheetOpen('finish')) void closeSheetIfOnTop('finish');
	});

	async function finish() {
		if (!training || !shown || leaving) return;
		leaving = shown;
		const finished = await training.finish(place);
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
	<LogSet {...opened} onlog={(set: SetDraft) => log.log(place, set)} />
{/if}

<CardNote
	bind:this={exerciseNote}
	name="exercise-note"
	title="Exercise Note"
	exercise={noted?.exercise ?? ''}
	note={noted?.exerciseNote ?? ''}
	editable={!!noted && canEditExerciseNote(noted)}
	onsave={saveExerciseNote}
/>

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
