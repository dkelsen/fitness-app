import { EXERCISE, exerciseSafetyRule, librarySafetyRule } from '#lib/exercises/exercises.js';
import {
	PRESCRIPTION,
	PROGRAM,
	WORKOUT_DAY,
	prescriptionSafetyRule
} from '#lib/programs/programs.js';
import { prescribedExerciseIds } from '#lib/programs/prescribed.js';
import { programSources } from '#lib/programs/sources.js';
import type { RecordType, SafetyRule } from '#lib/sync/store.js';

export const recordTypes: RecordType[] = [EXERCISE, PROGRAM, WORKOUT_DAY, PRESCRIPTION];
export const schemaVersion = 6;

export const safetyRules: Record<string, SafetyRule> = {
	[EXERCISE.name]: exerciseSafetyRule(prescribedExerciseIds),
	[PROGRAM.name]: librarySafetyRule((id) => programSources.hasLoggedData(id)),
	[PRESCRIPTION.name]: prescriptionSafetyRule
};
