import type { ReadRecords, RecordType, Shown } from '#lib/sync/store.js';

export const CYCLE: RecordType = {
	name: 'cycle',
	fields: ['programId', 'weeks', 'perWeek', 'startedAt', 'endedEarlyInWeek']
};

export const SKIPPED_CYCLE_DAY: RecordType = {
	name: 'skippedCycleDay',
	fields: ['cycleId', 'week', 'day', 'workoutDayId', 'name']
};

export const PLANNED_EXERCISE: RecordType = {
	name: 'plannedExercise',
	// eslint-disable-next-line local/no-comments -- spec #195 asks for this reason in the code
	// Keeps the range, because Programs have no versions: after an edit, only this copy tells "last time" at which range its Sets were logged.
	fields: [
		'parentId',
		'prescriptionId',
		'exerciseId',
		'sets',
		'from',
		'to',
		'sortKey',
		'supersetId'
	]
};

export interface CycleDayPlace {
	cycleId: string;
	week: number;
	day: number;
}

export interface SkippedCycleDay extends CycleDayPlace {
	id: string;
	workoutDayId: string;
	name: string;
}

export interface Cycle {
	id: string;
	programId: string;
	weeks: number;
	perWeek: number;
	startedAt: number;
	endedEarlyInWeek: number | undefined;
}

export async function readCycles(read: ReadRecords): Promise<Cycle[]> {
	return (await read(CYCLE.name)).map((record) => ({
		id: record.id,
		programId: String(record.programId),
		weeks: Number(record.weeks),
		perWeek: Number(record.perWeek),
		startedAt: Number(record.startedAt),
		endedEarlyInWeek:
			record.endedEarlyInWeek === undefined ? undefined : Number(record.endedEarlyInWeek)
	}));
}

export async function readSkips(read: ReadRecords): Promise<SkippedCycleDay[]> {
	return (await read(SKIPPED_CYCLE_DAY.name)).map((record) => ({
		id: record.id,
		cycleId: String(record.cycleId),
		week: Number(record.week),
		day: Number(record.day),
		workoutDayId: String(record.workoutDayId),
		name: String(record.name)
	}));
}

export async function readPlannedIn(
	read: ReadRecords,
	parents: ReadonlySet<string>
): Promise<Shown[]> {
	const planned = await read(PLANNED_EXERCISE.name);
	return planned.filter((record) => parents.has(String(record.parentId)));
}
