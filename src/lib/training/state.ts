import type { PlannedDay } from '#lib/programs/programs.js';
import type { Cycle, CycleDayPlace, SkippedCycleDay } from './records.js';

export interface CycleDay {
	week: number;
	day: number;
	name: string;
	exercises: number;
	state: 'next' | 'open' | 'skipped';
}

interface MaybeArchived {
	id: string;
	archived?: unknown;
}

export function startedLast(cycles: readonly Cycle[]): Cycle | undefined {
	return [...cycles].sort((a, b) => a.startedAt - b.startedAt || (a.id < b.id ? -1 : 1)).at(-1);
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

export function endedEarly(cycles: readonly Cycle[]): Cycle[] {
	const last = startedLast(cycles);
	return cycles.filter((cycle) => cycle !== last || cycle.endedEarlyInWeek !== undefined);
}

export function samePlace(a: CycleDayPlace, b: CycleDayPlace): boolean {
	return a.cycleId === b.cycleId && a.week === b.week && a.day === b.day;
}

export function shownSkips(skips: readonly SkippedCycleDay[]): SkippedCycleDay[] {
	const byAge = [...skips].sort((a, b) => (a.id < b.id ? -1 : 1));
	return byAge.filter((skip, at) => byAge.findIndex((other) => samePlace(other, skip)) === at);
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
	skips: readonly SkippedCycleDay[]
): PlacedDay[] {
	const shown = shownSkips(skips);
	const days = Array.from({ length: cycle.weeks * cycle.perWeek }, (_, place): PlacedDay => {
		const week = Math.floor(place / cycle.perWeek) + 1;
		const day = (place % cycle.perWeek) + 1;
		const skip = shown.find((one) => samePlace(one, { cycleId: cycle.id, week, day }));
		const workoutDay = rotation[place % rotation.length];
		return {
			week,
			day,
			name: (skip ?? workoutDay)?.name ?? '',
			workoutDayId: skip?.workoutDayId ?? workoutDay?.id ?? '',
			copyId: skip?.id,
			state: skip ? 'skipped' : 'open'
		};
	});
	const next = days.find((day) => day.state === 'open');
	if (next) next.state = 'next';
	return days;
}

export function currentWeekOf(cycle: Cycle, days: readonly PlacedDay[]): number {
	return days.find((day) => day.state === 'next')?.week ?? cycle.weeks;
}

export function weekReached(cycle: Cycle, skips: readonly SkippedCycleDay[]): number {
	return cycle.endedEarlyInWeek ?? currentWeekOf(cycle, placedDays(cycle, [], skips));
}
