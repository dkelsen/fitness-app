import type { LoggingExercise } from './sessions.js';

export function cardLine({
	range,
	exerciseNote
}: Pick<LoggingExercise, 'range' | 'exerciseNote'>): string {
	return exerciseNote ? `${range} · ${exerciseNote}` : range;
}
