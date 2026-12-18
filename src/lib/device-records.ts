import { EXERCISE, exerciseSafetyRule, isReferredTo } from '#lib/exercises/exercises.js';
import type { RecordType, SafetyRule } from '#lib/sync/store.js';

export const recordTypes: RecordType[] = [EXERCISE];
export const schemaVersion = 4;

export const safetyRules: Record<string, SafetyRule> = {
	[EXERCISE.name]: exerciseSafetyRule(isReferredTo)
};
