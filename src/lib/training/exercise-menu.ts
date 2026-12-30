import type { LoggingExercise } from './training.js';

export type NoteAction =
	| 'read-exercise-note'
	| 'add-exercise-note'
	| 'read-session-note'
	| 'add-session-note'
	| 'read-last-note';

export type CardAction = NoteAction | 'swap-exercise';

interface CardMenuItem {
	label: string;
	action: CardAction;
}

export function canEditExerciseNote(exercise: Pick<LoggingExercise, 'exerciseArchived'>): boolean {
	return !exercise.exerciseArchived;
}

export function exerciseMenu(
	exercise: Pick<LoggingExercise, 'exerciseNote' | 'sessionNote' | 'exerciseArchived'>
): CardMenuItem[] {
	const items: CardMenuItem[] = [];
	if (!exercise.exerciseNote && canEditExerciseNote(exercise))
		items.push({ label: 'Add Exercise Note', action: 'add-exercise-note' });
	if (!exercise.sessionNote) items.push({ label: 'Add Session Note', action: 'add-session-note' });
	items.push({ label: 'Swap Exercise', action: 'swap-exercise' });
	return items;
}
