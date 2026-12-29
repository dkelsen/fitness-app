<script lang="ts">
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import BasicDialog from '#lib/components/BasicDialog.svelte';
	import { refocusPageWhenLost } from '#lib/components/focus.js';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import WideButton from '#lib/components/settings/WideButton.svelte';
	import { deviceExercises, deviceTraining } from '#lib/device-store.js';
	import type { Exercise } from '#lib/exercises/exercises.js';
	import { back } from '#lib/navigation/browser-history.js';
	import {
		closeEmptySheets,
		closeSheet,
		closeSheetIfOnTop,
		isSheetOpen,
		openSheet
	} from '#lib/navigation/navigation.js';
	import { showProblem } from '#lib/problem/problem.svelte.js';
	import { closeSpentSnackbar, showSnackbar } from '#lib/snackbar/snackbar.svelte.js';
	import { offerUndoClear } from '#lib/training/offer-undo-clear.js';
	import { placeIn } from '#lib/training/cycle-day-address.js';
	import type { CardAction, NoteAction } from '#lib/training/exercise-menu.js';
	import ExerciseNotes from '#lib/training/ExerciseNotes.svelte';
	import { finishQuestion } from '#lib/training/finish-question.js';
	import LoggingCards from '#lib/training/LoggingCards.svelte';
	import LogSet from '#lib/training/LogSet.svelte';
	import SwapExercise from '#lib/training/SwapExercise.svelte';
	import type {
		LoggingBox,
		LoggingExercise,
		LoggingPage,
		SetDraft,
		SetPlace,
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
		if (result.ok) await closeSpentSnackbar();
		return result;
	}

	async function clear(log: TrainingLog, exercise: LoggingExercise, set: SetPlace) {
		const result = await log.clear(place, set);
		if (result.ok) {
			offerUndoClear(log, exercise.exercise, result.cleared);
			refocusPageWhenLost();
		}
		return result;
	}

	let swap = $state<{ start: (exercise: LoggingExercise) => void }>();
	let cards = $state<{
		focusTarget: (exercise: LoggingExercise) => HTMLElement | null | undefined;
	}>();
	let notes = $state<{ start: (exercise: LoggingExercise, action: NoteAction) => void }>();
	const focusTarget = (exercise: LoggingExercise) => cards?.focusTarget(exercise);

	function act(exercise: LoggingExercise, action: CardAction) {
		if (action === 'swap-exercise') swap?.start(exercise);
		else notes?.start(exercise, action);
	}

	$effect(() => closeEmptySheets({ 'log-set': !!opened }));

	const question = $derived(shown && finishQuestion(shown));

	let sessionToFinish: string | undefined;

	function askToFinish() {
		sessionToFinish = shown?.sessionId;
		if (question) void openSheet('finish');
		else void finish();
	}

	$effect(() => {
		if (shown === undefined || question || !isSheetOpen('finish')) return;
		void closeSheetIfOnTop('finish').then(() => refocusPageWhenLost());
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
		<LoggingCards bind:this={cards} exercises={shown.exercises} onopen={open} onaction={act} />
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

{#if training && shown}
	<SwapExercise
		bind:this={swap}
		log={training}
		{place}
		page={shown}
		exercises={$exercises ?? []}
		{focusTarget}
	/>
{/if}

<ExerciseNotes bind:this={notes} {place} exercises={shown?.exercises} {focusTarget} />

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
