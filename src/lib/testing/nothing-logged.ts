import type { ExerciseSources } from '#lib/exercises/exercises.js';

export const nothingLogged: ExerciseSources = {
	loggedExerciseIds: () => Promise.resolve(new Set())
};
