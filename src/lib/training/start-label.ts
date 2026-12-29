import type { CycleDay, CycleDayPage, RunningCycle } from './training.js';

export type StartLabel = 'Start' | 'Resume';

export function labelOnCard(
	{ week, day, state, exercises }: CycleDay,
	inProgress: RunningCycle['inProgress']
): StartLabel | undefined {
	if (inProgress?.week === week && inProgress.day === day) return 'Resume';
	return state === 'next' && exercises > 0 ? 'Start' : undefined;
}

export function labelOnPage({
	inProgress,
	canStart
}: Pick<CycleDayPage, 'inProgress' | 'canStart'>): StartLabel | undefined {
	if (inProgress) return 'Resume';
	return canStart ? 'Start' : undefined;
}

export function showsAsSkipped(state: CycleDay['state'], start: StartLabel | undefined): boolean {
	return state === 'skipped' && start !== 'Resume';
}
