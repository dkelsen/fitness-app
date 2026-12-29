import { EXERCISE, exerciseSafetyRule } from '#lib/exercises/exercises.js';
import {
	PRESCRIPTION,
	PROGRAM,
	WORKOUT_DAY,
	programSafetyRules,
	type ProgramSources
} from '#lib/programs/programs.js';
import { prescribedExerciseIds } from '#lib/programs/prescribed.js';
import {
	ownRecordsRule,
	type ReadRecords,
	type RecordType,
	type SafetyRule
} from '#lib/sync/store.js';
import {
	CYCLE,
	LIFTING_SESSION,
	PRESCRIPTION_COPY,
	SET,
	SKIPPED_CYCLE_DAY
} from '#lib/training/records.js';
import { hideClearedSets } from '#lib/training/state.js';
import { programSources, trainedExerciseIds } from '#lib/training/sources.js';

export const recordTypes: RecordType[] = [
	EXERCISE,
	PROGRAM,
	WORKOUT_DAY,
	PRESCRIPTION,
	CYCLE,
	SKIPPED_CYCLE_DAY,
	PRESCRIPTION_COPY,
	LIFTING_SESSION,
	SET
];
export const schemaVersion = 14;

async function referredExerciseIds(read: ReadRecords): Promise<ReadonlySet<string>> {
	const [prescribed, trained] = await Promise.all([
		prescribedExerciseIds(read),
		trainedExerciseIds(read)
	]);
	return new Set([...prescribed, ...trained]);
}

export function deviceSafetyRules(sources: ProgramSources): Record<string, SafetyRule> {
	return {
		[EXERCISE.name]: exerciseSafetyRule(referredExerciseIds),
		...programSafetyRules(sources),
		[SET.name]: ownRecordsRule(hideClearedSets)
	};
}

export const safetyRules = deviceSafetyRules(programSources);
