<script lang="ts">
	import { tick } from 'svelte';
	import type { Readable } from 'svelte/store';
	import { giveFocus, refocusWhenLost } from '#lib/components/focus.js';
	import type { Exercise } from '#lib/exercises/exercises.js';
	import {
		closeEmptySheets,
		closeSheet,
		closeSheetIfOnTop,
		closeSheetsFrom,
		isSheetOpen,
		openSheet
	} from '#lib/navigation/navigation.js';
	import { showProblem } from '#lib/problem/problem.svelte.js';
	import ExercisePicker from '#lib/programs/ExercisePicker.svelte';
	import PrescriptionDialog from '#lib/programs/PrescriptionDialog.svelte';
	import type { PrescriptionDraft } from '#lib/programs/programs.js';
	import { anotherCycleRuns, offerUndo } from './offer-undo.js';
	import SwapChoice, { type SwapFor } from './SwapChoice.svelte';
	import type {
		LoggingExercise,
		LoggingPage,
		LoggingPlace,
		NoWorkoutDayUpdate,
		PlanForm,
		Swap,
		TrainingLog,
		UndoResult,
		WorkoutDayUpdate
	} from './training.js';

	let {
		log,
		place,
		page,
		exercises,
		focusTarget
	}: {
		log: TrainingLog;
		place: LoggingPlace;
		page: LoggingPage;
		exercises: readonly Exercise[];
		focusTarget: (exercise: LoggingExercise) => HTMLElement | null | undefined;
	} = $props();

	interface Picked {
		swap: Swap;
		name: string;
		old: LoggingExercise;
		typed?: PrescriptionDraft;
	}

	const FOR_TODAY = 'This Lifting Session only';
	const REFUSED = "Couldn't swap";

	let swapping = $state<LoggingExercise>();
	let picks = $state<{ query: string; ids: string[] }>({ query: '', ids: [] });
	let picked = $state<Picked>();
	let update = $state<Readable<WorkoutDayUpdate | NoWorkoutDayUpdate | undefined>>();
	let form = $state<
		PlanForm & { subtitle: string; onsave: (plan: PrescriptionDraft) => Promise<boolean> }
	>();
	let draft = $state<PrescriptionDraft>({ sets: 0, from: 0, to: 0 });
	let busy = $state(false);

	const planned = $derived(new Set(page.exercises.map(({ exerciseId }) => exerciseId)));

	export function start(exercise: LoggingExercise) {
		swapping = exercise;
		picks = { query: '', ids: [] };
		void openSheet('exercise-picker');
	}

	async function pick([to]: string[]): Promise<boolean> {
		if (!swapping) return false;
		const swap = { prescriptionId: swapping.id, from: swapping.exerciseId, to };
		const name = exercises.find(({ id }) => id === to)?.name ?? '';
		picked = { swap, name, old: swapping };
		update = log.swapUpdate(place, swap).live();
		await closeSheetsFrom('exercise-picker');
		await openSheet('swap-choice');
		return true;
	}

	function swapped({ name, old }: Picked, undo: () => Promise<UndoResult>) {
		offerUndo(
			{ text: `Swapped to ${name}`, subject: name },
			{ run: undo, spent: () => anotherCycleRuns(log, place) }
		);
		refocusWhenLost(document.body, () => focusTarget(old));
	}

	async function saveForToday(plan?: PrescriptionDraft): Promise<boolean> {
		if (!picked) return false;
		const chosen = picked;
		const done = await log.swap(place, chosen.swap, plan);
		if (!done.ok) {
			showProblem({ headline: REFUSED, text: done.problem });
			return false;
		}
		await (plan ? closeSheetsFrom('prescription-edit') : closeSheetIfOnTop('swap-choice'));
		swapped(chosen, () => log.undoSwap(place, chosen.swap));
		return true;
	}

	async function askForPlan(asked: NonNullable<typeof form>) {
		form = asked;
		draft = { ...(picked?.typed ?? asked.start) };
		await closeSheet();
		await openSheet('prescription-edit');
	}

	async function choose(choice: SwapFor) {
		const found = $update;
		if (busy || !found) return;
		busy = true;
		if (choice === 'workout-day' && found.ok) {
			const subtitle = `Update ${found.day}`;
			if (found.problem) showProblem({ headline: REFUSED, text: found.problem });
			else await askForPlan({ ...found, subtitle, onsave: saveInWorkoutDay });
		} else if ((found.ok || found.onlyToday) && !found.logged) {
			await askForPlan({ ...found, subtitle: FOR_TODAY, onsave: saveForToday });
		} else {
			await saveForToday();
		}
		busy = false;
	}

	$effect(() =>
		closeEmptySheets({
			'exercise-picker': !!swapping,
			'swap-choice': !!picked,
			'prescription-edit': !!picked && !!form
		})
	);

	const refusal = $derived(
		$update && !$update.ok && !$update.onlyToday ? $update.problem : undefined
	);

	$effect(() => {
		if (!refusal || busy || !isSheetOpen('swap-choice')) return;
		void closeWith(refusal);
	});

	async function closeWith(problem: string) {
		await closeSheetIfOnTop('swap-choice');
		await tick();
		const main = document.querySelector<HTMLElement>('main');
		if (main) giveFocus(main);
		showProblem({ headline: REFUSED, text: problem });
	}

	async function saveInWorkoutDay(plan: PrescriptionDraft): Promise<boolean> {
		if (!picked) return false;
		const chosen = picked;
		const done = await log.swapAndUpdate(place, chosen.swap, plan);
		if (done.ok) {
			await closeSheetsFrom('prescription-edit');
			swapped(chosen, () => log.undoSwapAndUpdate(place, done.swapped));
			return true;
		}
		if (done.onlyToday) {
			picked = { ...chosen, typed: plan };
			await closeSheetsFrom('prescription-edit');
			await openSheet('swap-choice');
		}
		showProblem({ headline: REFUSED, text: done.problem });
		return done.onlyToday === true;
	}
</script>

{#if swapping && isSheetOpen('exercise-picker')}
	<ExercisePicker
		day={page}
		holds={planned}
		{exercises}
		bind:picks
		onsave={pick}
		title="Swap {swapping.exercise}"
		save="Swap"
		single
	/>
{/if}

{#if picked && $update && isSheetOpen('swap-choice')}
	<SwapChoice exercise={picked.name} canUpdate={$update.ok} onswap={choose} />
{/if}

{#if picked && form && isSheetOpen('prescription-edit')}
	<PrescriptionDialog
		title={picked.name}
		subtitle={form.subtitle}
		timed={form.timed}
		start={form.start}
		bind:draft
		onsave={form.onsave}
	/>
{/if}
