import type { ExerciseSources } from '#lib/exercises/exercises.js';

export const nothingLogged: ExerciseSources = { loggedSets: () => Promise.resolve([]) };
