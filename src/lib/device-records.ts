import { EXERCISE, isReferredTo, librarySafetyRule } from '#lib/exercises/exercises.js';
import { PROGRAM, WORKOUT_DAY } from '#lib/programs/programs.js';
import { programSources } from '#lib/programs/sources.js';
import type { RecordType, SafetyRule } from '#lib/sync/store.js';

export const recordTypes: RecordType[] = [EXERCISE, PROGRAM, WORKOUT_DAY];
export const schemaVersion = 5;

export const safetyRules: Record<string, SafetyRule> = {
	[EXERCISE.name]: librarySafetyRule(isReferredTo),
	[PROGRAM.name]: librarySafetyRule((id) => programSources.hasLoggedData(id))
};
