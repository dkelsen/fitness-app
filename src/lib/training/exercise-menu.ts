import type { LoggingExercise } from './sessions.js';

export type CardAction = 'read-exercise-note' | 'add-exercise-note' | 'swap-exercise';

export interface CardMenuItem {
	label: string;
	action: CardAction;
}

export function canEditExerciseNote(exercise: Pick<LoggingExercise, 'exerciseArchived'>): boolean {
	return !exercise.exerciseArchived;
}

export function exerciseMenu(
	exercise: Pick<LoggingExercise, 'exerciseNote' | 'exerciseArchived'>
): CardMenuItem[] {
	const items: CardMenuItem[] = [];
	if (!exercise.exerciseNote && canEditExerciseNote(exercise))
		items.push({ label: 'Add Exercise Note', action: 'add-exercise-note' });
	items.push({ label: 'Swap Exercise', action: 'swap-exercise' });
	return items;
}
