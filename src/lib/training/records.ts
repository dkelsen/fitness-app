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
		'supersetId',
		'swappedInAt',
		'sessionNote',
		'notedAt'
	]
};

export const LIFTING_SESSION: RecordType = {
	name: 'liftingSession',
	fields: ['cycleId', 'week', 'day', 'programId', 'workoutDayId', 'name', 'startedAt', 'finishedAt']
};

export const SET: RecordType = {
	name: 'set',
	fields: ['plannedExerciseId', 'number', 'weight', 'count', 'savedAt']
};

export interface CycleDayPlace {
	cycleId: string;
	week: number;
	day: number;
}

export interface LoggingPlace extends CycleDayPlace {
	redoOf?: string;
}

export interface SkippedCycleDay extends CycleDayPlace {
	id: string;
	workoutDayId: string;
	name: string;
}

export interface LiftingSession extends CycleDayPlace {
	id: string;
	programId: string;
	workoutDayId: string;
	name: string;
	startedAt: number;
	finishedAt: number | undefined;
}

export interface LoggedSet {
	id: string;
	plannedExerciseId: string;
	number: number;
	weight: number | null;
	count: number;
	savedAt: number;
}

export interface Cycle {
	id: string;
	programId: string;
	weeks: number;
	perWeek: number;
	startedAt: number;
	endedEarlyInWeek: number | undefined;
}

export function hasNumbers(record: Shown, ...fields: string[]): boolean {
	return fields.every((field) => Number.isFinite(record[field]));
}

export async function readCycles(read: ReadRecords): Promise<Cycle[]> {
	const arrived = (await read(CYCLE.name)).filter((record) =>
		hasNumbers(record, 'weeks', 'perWeek', 'startedAt')
	);
	return arrived.map((record) => ({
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
	const arrived = (await read(SKIPPED_CYCLE_DAY.name)).filter(
		(record) => hasNumbers(record, 'week', 'day') && typeof record.name === 'string'
	);
	return arrived.map((record) => ({
		id: record.id,
		cycleId: String(record.cycleId),
		week: Number(record.week),
		day: Number(record.day),
		workoutDayId: String(record.workoutDayId),
		name: String(record.name)
	}));
}

function setArrived(record: Shown): boolean {
	return record.weight !== undefined && hasNumbers(record, 'number', 'count', 'savedAt');
}

export function loggedSets(records: readonly Shown[]): LoggedSet[] {
	return records.filter(setArrived).map((record) => ({
		id: record.id,
		plannedExerciseId: String(record.plannedExerciseId),
		number: Number(record.number),
		weight: record.weight === null ? null : Number(record.weight),
		count: Number(record.count),
		savedAt: Number(record.savedAt)
	}));
}

export interface Logged {
	sets: Shown[];
	planned: Shown[];
	sessions: LiftingSession[];
	emptied: LiftingSession[];
	programIds: ReadonlySet<string>;
}

function sessionArrived(record: Shown): boolean {
	return (
		hasNumbers(record, 'week', 'day', 'startedAt') &&
		['cycleId', 'programId', 'workoutDayId', 'name'].every(
			(field) => typeof record[field] === 'string'
		)
	);
}

export function liftingSessions(records: readonly Shown[]): LiftingSession[] {
	return records.filter(sessionArrived).map((record) => ({
		id: record.id,
		cycleId: String(record.cycleId),
		week: Number(record.week),
		day: Number(record.day),
		programId: String(record.programId),
		workoutDayId: String(record.workoutDayId),
		name: String(record.name),
		startedAt: Number(record.startedAt),
		finishedAt: typeof record.finishedAt === 'number' ? record.finishedAt : undefined
	}));
}

export async function readLogged(read: ReadRecords): Promise<Logged> {
	const [sets, allPlanned, allSessions] = await Promise.all([
		read(SET.name),
		read(PLANNED_EXERCISE.name),
		read(LIFTING_SESSION.name)
	]);
	const withSet = new Set(sets.map((record) => record.plannedExerciseId));
	const planned = allPlanned.filter((record) => withSet.has(record.id));
	const parents = new Set(planned.map((record) => record.parentId));
	const withSets = allSessions.filter((record) => parents.has(record.id));
	const programIds = new Set(withSets.map((record) => String(record.programId)));
	const emptied = liftingSessions(allSessions.filter((record) => !parents.has(record.id)));
	return { sets, planned, sessions: liftingSessions(withSets), emptied, programIds };
}

export function setsIn({ sets, planned }: Logged, sessionId: string): Shown[] {
	const own = new Set(
		planned.filter((record) => record.parentId === sessionId).map((record) => record.id)
	);
	return sets.filter((record) => own.has(String(record.plannedExerciseId)));
}

export async function readPlannedIn(
	read: ReadRecords,
	parents: ReadonlySet<string>
): Promise<Shown[]> {
	const planned = await read(PLANNED_EXERCISE.name);
	return planned.filter((record) => parents.has(String(record.parentId)));
}
