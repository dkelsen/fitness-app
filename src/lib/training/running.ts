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
	isFinished,
	placedDays,
	runningCycle,
	sessionInProgress,
	startedLast,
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
	finished: readonly LiftingSession[];
}

export async function readSessions(read: ReadRecords, programs: readonly MaybeArchived[]) {
	const [cycles, { sessions }] = await Promise.all([readCycles(read), readLogged(read)]);
	const session = sessionInProgress(cycles, programs, sessions);
	return { cycles, session, finished: sessions.filter((one) => one !== session) };
}

export interface InProgress extends CycleDayPlace {
	name: string;
}

export function inProgressOf({ cycleId, week, day, name }: LiftingSession): InProgress {
	return { cycleId, week, day, name };
}

export async function readInProgress(read: ReadRecords): Promise<InProgress | null> {
	const { session } = await readSessions(read, await read(PROGRAM.name));
	return session ? inProgressOf(session) : null;
}

export async function readHasFinished(read: ReadRecords): Promise<boolean> {
	return (await readSessions(read, await read(PROGRAM.name))).finished.length > 0;
}

export async function readTrained(
	read: ReadRecords,
	programs: readonly MaybeArchived[]
): Promise<Trained & { cycles: Cycle[] }> {
	const [skips, sessions] = await Promise.all([readSkips(read), readSessions(read, programs)]);
	return { skips, ...sessions };
}

export interface LastCycle {
	running?: Running;
	finished?: ProgramPlan;
}

export async function readLastCycle(
	read: ReadRecords,
	plans: readonly ProgramPlan[]
): Promise<LastCycle> {
	const { cycles, ...trained } = await readTrained(read, plans);
	const last = startedLast(cycles);
	const plan = plans.find(({ id }) => id === last?.programId);
	if (!last || !plan) return {};
	if (isFinished(last, trained)) return { finished: plan };
	const cycle = runningCycle(cycles, plans, trained);
	if (!cycle) return {};
	const days = placedDays(cycle, plan.rotation, trained);
	const currentWeek = currentWeekOf(cycle, days);
	const { session, finished } = trained;
	return { running: { cycle, plan, days, currentWeek, session, finished } };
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
