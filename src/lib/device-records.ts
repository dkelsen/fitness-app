import { EXERCISE, exerciseSafetyRule } from '#lib/exercises/exercises.js';
import {
	PRESCRIPTION,
	PROGRAM,
	WORKOUT_DAY,
	programSafetyRules,
	type ProgramSources
} from '#lib/programs/programs.js';
import { prescribedExerciseIds } from '#lib/programs/prescribed.js';
import { programSources } from '#lib/programs/sources.js';
import type { RecordType, SafetyRule } from '#lib/sync/store.js';

export const recordTypes: RecordType[] = [EXERCISE, PROGRAM, WORKOUT_DAY, PRESCRIPTION];
export const schemaVersion = 6;

export function deviceSafetyRules(sources: ProgramSources): Record<string, SafetyRule> {
	return {
		[EXERCISE.name]: exerciseSafetyRule(prescribedExerciseIds),
		...programSafetyRules(sources)
	};
}

export const safetyRules = deviceSafetyRules(programSources);
