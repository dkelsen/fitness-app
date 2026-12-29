import { PRESCRIPTION, PROGRAM, type ProgramPlan } from '#lib/programs/programs.js';
import type { ReadRecords, Shown } from '#lib/sync/store.js';
import {
	hasNumbers,
	PLANNED_EXERCISE,
	readCycles,
	readLogged,
	readSkips,
	type Cycle,
	type CycleDayPlace,
	type LiftingSession
} from './records.js';
import {
	currentWeekOf,
	placedDays,
	runningCycle,
	sessionInProgress,
	type MaybeArchived,
	type PlacedDay,
	type Trained
} from './state.js';

export interface Running {
	cycle: Cycle;
	plan: ProgramPlan;
	days: PlacedDay[];
	currentWeek: number;
	session: LiftingSession | undefined;
	finished: LiftingSession[];
}

export async function readCycleAndSession(read: ReadRecords, programs: readonly MaybeArchived[]) {
	const [cycles, { sessions }] = await Promise.all([readCycles(read), readLogged(read)]);
	const cycle = runningCycle(cycles, programs);
	const session = sessionInProgress(cycle, sessions);
	return { cycle, session, finished: sessions.filter((one) => one !== session) };
}

export interface InProgress extends CycleDayPlace {
	name: string;
}

export function inProgressOf({ cycleId, week, day, name }: LiftingSession): InProgress {
	return { cycleId, week, day, name };
}

export async function readInProgress(read: ReadRecords): Promise<InProgress | null> {
	const { session } = await readCycleAndSession(read, await read(PROGRAM.name));
	return session ? inProgressOf(session) : null;
}

export async function readHasFinished(read: ReadRecords): Promise<boolean> {
	return (await readTrained(read)).finished.length > 0;
}

export async function readTrained(read: ReadRecords): Promise<Trained> {
	const [skips, { session, finished }] = await Promise.all([
		readSkips(read),
		read(PROGRAM.name).then((programs) => readCycleAndSession(read, programs))
	]);
	return { skips, finished, session };
}

export async function readRunning(
	read: ReadRecords,
	plans: readonly ProgramPlan[]
): Promise<Running | undefined> {
	const [skips, { cycle, session, finished }] = await Promise.all([
		readSkips(read),
		readCycleAndSession(read, plans)
	]);
	const plan = plans.find(({ id }) => id === cycle?.programId);
	if (!cycle || !plan) return undefined;
	const days = placedDays(cycle, plan.rotation, { skips, finished, session });
	return { cycle, plan, days, currentWeek: currentWeekOf(cycle, days), session, finished };
}

function planArrived(record: Shown): boolean {
	return (
		typeof record.exerciseId === 'string' &&
		hasNumbers(record, 'sets', 'from', 'to') &&
		typeof record.sortKey === 'string' &&
		typeof record.supersetId === 'string'
	);
}

export async function readPlansOf(
	read: ReadRecords,
	days: readonly PlacedDay[]
): Promise<Shown[][]> {
	const [prescriptions, planned] = await Promise.all([
		read(PRESCRIPTION.name),
		read(PLANNED_EXERCISE.name)
	]);
	const shown = prescriptions.filter(planArrived);
	const copied = planned.filter(planArrived);
	return days.map(({ copyId, workoutDayId }) =>
		copyId === undefined
			? shown.filter((record) => record.workoutDayId === workoutDayId)
			: copied.filter((record) => record.parentId === copyId)
	);
}
