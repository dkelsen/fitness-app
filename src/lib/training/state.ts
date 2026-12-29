import type { PlannedDay } from '#lib/programs/programs.js';
import type {
	Cycle,
	CycleDayPlace,
	LiftingSession,
	LoggedSet,
	SkippedCycleDay
} from './records.js';

export interface CycleDay {
	week: number;
	day: number;
	name: string;
	exercises: number;
	state: 'next' | 'open' | 'done' | 'skipped';
}

export interface MaybeArchived {
	id: string;
	archived?: unknown;
}

interface Started {
	id: string;
	startedAt: number;
}

export function laterThan(earlier: readonly number[], now: number): number {
	return earlier.filter(Number.isFinite).reduce((time, one) => Math.max(time, one + 1), now);
}

function byStartTime(a: Started, b: Started): number {
	return a.startedAt - b.startedAt || (a.id < b.id ? -1 : 1);
}

export function startedLast<T extends Started>(all: readonly T[]): T | undefined {
	return [...all].sort(byStartTime).at(-1);
}

export function runningCycle(
	cycles: readonly Cycle[],
	programs: readonly MaybeArchived[]
): Cycle | undefined {
	const last = startedLast(cycles);
	if (last?.endedEarlyInWeek !== undefined) return undefined;
	const program = programs.find(({ id }) => id === last?.programId);
	return program && program.archived !== true ? last : undefined;
}

export function sessionInProgress(
	running: Cycle | undefined,
	sessions: readonly LiftingSession[]
): LiftingSession | undefined {
	const last = startedLast(sessions);
	return last && !last.finished && last.cycleId === running?.id ? last : undefined;
}

export function shownSets(sets: readonly LoggedSet[]): Map<string, LoggedSet> {
	const byAge = [...sets].sort((a, b) => a.savedAt - b.savedAt || (a.id < b.id ? -1 : 1));
	return new Map(byAge.map((set) => [setKey(set.plannedExerciseId, set.number), set]));
}

export function setKey(plannedExerciseId: string, number: number): string {
	return `${plannedExerciseId} ${number}`;
}

export function endedEarly(cycles: readonly Cycle[]): Cycle[] {
	const last = startedLast(cycles);
	return cycles.filter((cycle) => cycle !== last || cycle.endedEarlyInWeek !== undefined);
}

export function samePlace(a: CycleDayPlace, b: CycleDayPlace): boolean {
	return a.cycleId === b.cycleId && a.week === b.week && a.day === b.day;
}

function placeKey({ cycleId, week, day }: CycleDayPlace): string {
	return `${cycleId} ${week} ${day}`;
}

export function shownSkips(skips: readonly SkippedCycleDay[]): SkippedCycleDay[] {
	const byAge = [...skips].sort((a, b) => (a.id < b.id ? -1 : 1));
	return byAge.filter((skip, at) => byAge.findIndex((other) => samePlace(other, skip)) === at);
}

export function resultsOf(finished: readonly LiftingSession[]): LiftingSession[] {
	const byStart = [...finished].sort(byStartTime);
	return [...new Map(byStart.map((session) => [placeKey(session), session])).values()];
}

export interface Trained {
	skips: readonly SkippedCycleDay[];
	finished: readonly LiftingSession[];
	session?: LiftingSession;
}

export interface PlacedDay {
	week: number;
	day: number;
	name: string;
	workoutDayId: string;
	copyId: string | undefined;
	state: CycleDay['state'];
}

export function placedDays(
	cycle: Cycle,
	rotation: readonly PlannedDay[],
	{ skips, finished, session }: Trained
): PlacedDay[] {
	const shown = shownSkips(skips);
	const results = new Map(resultsOf(finished).map((result) => [placeKey(result), result]));
	const days = Array.from({ length: cycle.weeks * cycle.perWeek }, (_, place): PlacedDay => {
		const week = Math.floor(place / cycle.perWeek) + 1;
		const day = (place % cycle.perWeek) + 1;
		const here = { cycleId: cycle.id, week, day };
		const skip = shown.find((one) => samePlace(one, here));
		const result = results.get(placeKey(here));
		const copy = session && samePlace(session, here) ? session : (result ?? skip);
		const workoutDay = rotation[place % rotation.length];
		return {
			week,
			day,
			name: (copy ?? workoutDay)?.name ?? '',
			workoutDayId: copy?.workoutDayId ?? workoutDay?.id ?? '',
			copyId: copy?.id,
			state: result ? 'done' : skip ? 'skipped' : 'open'
		};
	});
	const next = days.find((day) => day.state === 'open');
	if (next) next.state = 'next';
	return days;
}

export function currentWeekOf(cycle: Cycle, days: readonly PlacedDay[]): number {
	return days.find((day) => day.state === 'next')?.week ?? cycle.weeks;
}

export function weekReached(cycle: Cycle, trained: Trained): number {
	return cycle.endedEarlyInWeek ?? currentWeekOf(cycle, placedDays(cycle, [], trained));
}
