import type { CycleDayPlace, RunningCycle } from './training.js';

type KeptWeek = Pick<CycleDayPlace, 'cycleId' | 'week'>;

let kept: KeptWeek | undefined;

export function keepWeek({ cycleId, week }: KeptWeek): void {
	kept = { cycleId, week };
}

export function forgetWeek(): void {
	kept = undefined;
}

export function takeKeptWeek(): KeptWeek | undefined {
	const found = kept;
	kept = undefined;
	return found;
}

export function weekToChoose(
	left: KeptWeek | undefined,
	{ id, currentWeek, weeks }: Pick<RunningCycle, 'id' | 'currentWeek' | 'weeks'>
): number | undefined {
	if (left?.cycleId !== id || left.week === currentWeek) return undefined;
	return weeks[left.week - 1] && left.week;
}
