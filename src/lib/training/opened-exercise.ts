import type { LoggingExercise } from './training.js';

type Opened = Pick<LoggingExercise, 'exerciseId'>;

export function asShownNow<T extends Opened>(
	opened: T | undefined,
	exercises: readonly T[] | undefined
): T | undefined {
	return exercises?.find(({ exerciseId }) => exerciseId === opened?.exerciseId) ?? opened;
}
