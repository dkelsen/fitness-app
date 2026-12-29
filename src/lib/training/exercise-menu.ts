import type { LoggingExercise } from './sessions.js';

export interface ExerciseMenuItem {
	label: string;
	run: () => unknown;
}

export function exerciseMenu(
	exercise: Pick<LoggingExercise, 'exerciseNote' | 'exerciseArchived'>,
	run: { addExerciseNote: () => unknown }
): ExerciseMenuItem[] {
	const canAddNote = !exercise.exerciseNote && !exercise.exerciseArchived;
	return [...(canAddNote ? [{ label: 'Add Exercise Note', run: run.addExerciseNote }] : [])];
}
