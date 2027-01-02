import type { Readable } from 'svelte/store';
import type { Query, Store } from '#lib/sync/store.js';
import { canUndoClear, clearSet, undoClear, type ClearedSet } from './clear-set.js';
import { endCycle, readEndedEarly, readStartable, startCycle, type CycleDraft } from './cycles.js';
import { readCycleDay } from './cycle-days.js';
import { loadSampleTraining, readSampleLoaded } from './sample-training.js';
import { skipCycleDay, undoSkip } from './skip-cycle-day.js';
import { readLogging } from './logging-page.js';
import { finishSession, logSet, type SetDraft } from './sessions.js';
import { saveSessionNote } from './save-session-note.js';
import type { SetPlace } from './set-boxes.js';
import {
	readWorkoutDayUpdate,
	swapAndUpdate,
	undoSwapAndUpdate,
	type SwappedInWorkoutDay
} from './swap-update.js';
import type { Swap } from './swap-facts.js';
import { swapExercise, undoSwap } from './swaps.js';
import { readHome } from './home.js';
import { readExerciseProgress, readProgress, type ChartPeriod } from './progress.js';
import { readHasFinished, readInProgress } from './running.js';
import type { CycleDayPlace, LoggingPlace } from './records.js';
import type { PrescriptionDraft } from '#lib/programs/programs.js';

export {
	MAX_CYCLE_WEEKS,
	STARTING_CYCLE_WEEKS,
	startProblems,
	type CycleDraft,
	type CycleProblems,
	type EndedCycle,
	type StartableProgram,
	type StartResult
} from './cycles.js';
export type { UndoResult } from '#lib/commands.js';
export type { ClearedSet, ClearResult } from './clear-set.js';
export type { CycleDayPage, CycleDayResult, LoggedExercise } from './cycle-days.js';
export type { CycleDayPlace, LoggingPlace } from './records.js';
export type { FinishedCycle, Home, RunningCycle } from './home.js';
export type { InProgress } from '#lib/problem/finish-first.js';
export type { LoggingExercise, LoggingPage } from './logging-page.js';
export type { LogResult, SetDraft } from './sessions.js';
export { boxName, type LoggingBox, type SetBox, type SetPlace } from './set-boxes.js';
export type { Swap } from './swap-facts.js';
export type {
	NoWorkoutDayUpdate,
	PlanForm,
	SwapAndUpdateResult,
	SwappedInWorkoutDay,
	WorkoutDayUpdate
} from './swap-update.js';
export {
	CHART_PERIODS,
	DEFAULT_CHART_PERIOD,
	searchProgress,
	type ChartPeriod,
	type ExerciseProgress,
	type ProgressChart,
	type ProgressDay,
	type ProgressLine,
	type ProgressRow
} from './progress.js';
export type { SetProblems } from './set-values.js';
export type { CycleDay } from './state.js';

export type TrainingStore = Pick<Store, 'writeMany' | 'removeMany' | 'snapshot' | 'watch'>;

interface View<T> {
	read(): Promise<T>;
	live(): Readable<T | undefined>;
}

function view<T>(store: TrainingStore, query: Query<T>): View<T> {
	return { read: () => store.snapshot(query), live: () => store.watch(query) };
}

export function trainingLog(store: TrainingStore, { now }: { now: () => number }) {
	return {
		home: view(store, readHome),
		inProgress: view(store, readInProgress),
		hasFinished: view(store, readHasFinished),
		progress: (timeZone: string) =>
			view(store, (read) => readProgress(read, { now: now(), timeZone })),
		exerciseProgress: (exerciseId: string, timeZone: string, period?: ChartPeriod) =>
			view(store, (read) =>
				readExerciseProgress(read, exerciseId, { now: now(), timeZone }, period)
			),
		startable: view(store, readStartable),
		endedEarly: view(store, readEndedEarly),
		cycleDay: (place: CycleDayPlace) => view(store, (read) => readCycleDay(read, place)),
		logging: (place: LoggingPlace) => view(store, (read) => readLogging(read, place)),
		log: (place: LoggingPlace, set: SetDraft) => logSet(store, now, place, set),
		clear: (place: LoggingPlace, set: SetPlace) => clearSet(store, place, set),
		canUndoClear: (cleared: ClearedSet) => canUndoClear(store, cleared),
		undoClear: (cleared: ClearedSet) => undoClear(store, cleared),
		swap: (place: LoggingPlace, swap: Swap, draft?: PrescriptionDraft) =>
			swapExercise(store, now, place, swap, draft),
		undoSwap: (place: LoggingPlace, swap: Swap) => undoSwap(store, now, place, swap),
		swapUpdate: (place: LoggingPlace, swap: Swap) =>
			view(store, (read) => readWorkoutDayUpdate(read, place, swap)),
		swapAndUpdate: (place: LoggingPlace, swap: Swap, draft: PrescriptionDraft) =>
			swapAndUpdate(store, now, place, swap, draft),
		undoSwapAndUpdate: (place: LoggingPlace, swapped: SwappedInWorkoutDay) =>
			undoSwapAndUpdate(store, now, place, swapped),
		saveSessionNote: (place: LoggingPlace, exerciseId: string, note: string) =>
			saveSessionNote(store, now, place, exerciseId, note),
		finish: (place: CycleDayPlace, sessionId: string | undefined) =>
			finishSession(store, now, place, sessionId),
		skipCycleDay: (place: CycleDayPlace) => skipCycleDay(store, place),
		undoSkip: (place: CycleDayPlace) => undoSkip(store, place),
		start: (draft: CycleDraft) => startCycle(store, now, draft),
		end: (cycleId: string) => endCycle(store, cycleId),
		sampleLoaded: view(store, readSampleLoaded),
		loadSample: () => loadSampleTraining(store, now)
	};
}

export type TrainingLog = ReturnType<typeof trainingLog>;
