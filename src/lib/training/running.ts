import { PRESCRIPTION, type ProgramPlan } from '#lib/programs/programs.js';
import type { ReadRecords, Shown } from '#lib/sync/store.js';
import {
	hasNumbers,
	PLANNED_EXERCISE,
	readCycles,
	readLogged,
	readSkips,
	type Cycle,
	type LiftingSession
} from './records.js';
import {
	currentWeekOf,
	placedDays,
	runningCycle,
	sessionInProgress,
	type PlacedDay
} from './state.js';

export interface Running {
	cycle: Cycle;
	plan: ProgramPlan;
	days: PlacedDay[];
	currentWeek: number;
	session: LiftingSession | undefined;
}

export async function readRunning(
	read: ReadRecords,
	plans: readonly ProgramPlan[]
): Promise<Running | undefined> {
	const [cycles, skips, { sessions }] = await Promise.all([
		readCycles(read),
		readSkips(read),
		readLogged(read)
	]);
	const cycle = runningCycle(cycles, plans);
	const plan = plans.find(({ id }) => id === cycle?.programId);
	if (!cycle || !plan) return undefined;
	const session = sessionInProgress(cycle, sessions);
	const days = placedDays(cycle, plan.rotation, skips, session);
	return { cycle, plan, days, currentWeek: currentWeekOf(cycle, days), session };
}

export async function readPlansOf(
	read: ReadRecords,
	days: readonly PlacedDay[]
): Promise<Shown[][]> {
	const [prescriptions, planned] = await Promise.all([
		read(PRESCRIPTION.name),
		read(PLANNED_EXERCISE.name)
	]);
	const arrived = prescriptions.filter(
		(record) => hasNumbers(record, 'sets', 'from', 'to') && typeof record.sortKey === 'string'
	);
	return days.map(({ copyId, workoutDayId }) =>
		copyId === undefined
			? arrived.filter((record) => record.workoutDayId === workoutDayId)
			: planned.filter((record) => record.parentId === copyId)
	);
}
