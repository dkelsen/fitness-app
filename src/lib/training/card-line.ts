import type { LoggingExercise } from './training.js';

export function cardLine({
	range,
	exerciseNote
}: Pick<LoggingExercise, 'range' | 'exerciseNote'>): string {
	return exerciseNote ? `${range} · ${exerciseNote}` : range;
}
