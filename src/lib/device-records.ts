import { EXERCISE, exerciseSafetyRule } from '#lib/exercises/exercises.js';
import {
	PRESCRIPTION,
	PROGRAM,
	WORKOUT_DAY,
	programSafetyRules,
	type ProgramSources
} from '#lib/programs/programs.js';
import { prescribedExerciseIds } from '#lib/programs/prescribed.js';
import type { ReadRecords, RecordType, SafetyRule } from '#lib/sync/store.js';
import { CYCLE, PLANNED_EXERCISE, SKIPPED_CYCLE_DAY } from '#lib/training/records.js';
import { programSources, skippedExerciseIds } from '#lib/training/sources.js';

export const recordTypes: RecordType[] = [
	EXERCISE,
	PROGRAM,
	WORKOUT_DAY,
	PRESCRIPTION,
	CYCLE,
	SKIPPED_CYCLE_DAY,
	PLANNED_EXERCISE
];
export const schemaVersion = 10;

async function referredExerciseIds(read: ReadRecords): Promise<ReadonlySet<string>> {
	const [prescribed, skipped] = await Promise.all([
		prescribedExerciseIds(read),
		skippedExerciseIds(read)
	]);
	return new Set([...prescribed, ...skipped]);
}

export function deviceSafetyRules(sources: ProgramSources): Record<string, SafetyRule> {
	return {
		[EXERCISE.name]: exerciseSafetyRule(referredExerciseIds),
		...programSafetyRules(sources)
	};
}

export const safetyRules = deviceSafetyRules(programSources);
