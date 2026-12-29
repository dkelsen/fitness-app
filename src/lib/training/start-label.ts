import type { CycleDay, CycleDayPage, RunningCycle } from './training.js';

export type StartLabel = 'Start' | 'Resume';

export function isInProgress(
	{ week, day }: Pick<CycleDay, 'week' | 'day'>,
	inProgress: RunningCycle['inProgress']
): boolean {
	return inProgress?.week === week && inProgress.day === day;
}

export function labelOnCard(
	cycleDay: CycleDay,
	inProgress: RunningCycle['inProgress']
): StartLabel | undefined {
	if (isInProgress(cycleDay, inProgress)) return 'Resume';
	const { state, exercises } = cycleDay;
	return state === 'next' && exercises > 0 ? 'Start' : undefined;
}

export function labelOnPage({
	inProgress,
	canStart
}: Pick<CycleDayPage, 'inProgress' | 'canStart'>): StartLabel | undefined {
	if (inProgress) return 'Resume';
	return canStart ? 'Start' : undefined;
}

export function outcomeOf(
	state: CycleDay['state'],
	inProgress: boolean
): 'Done' | 'Skipped' | undefined {
	if (inProgress) return undefined;
	if (state === 'done') return 'Done';
	return state === 'skipped' ? 'Skipped' : undefined;
}
