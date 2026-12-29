import { PRESCRIPTION, PROGRAM, readPlans, type ProgramPlan } from '#lib/programs/programs.js';
import type { InProgress } from '#lib/problem/finish-first.js';
import type { ReadRecords, Shown } from '#lib/sync/store.js';
import { readJoined } from './joined.js';
import {
	PLANNED_EXERCISE,
	readCycles,
	readLogged,
	readSkips,
	type Cycle,
	type LiftingSession
} from './records.js';
import { planArrived, shownCopies } from './swapped-rows.js';
import {
	closedBy,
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
	inProgress: InProgress | undefined;
	finished: readonly LiftingSession[];
}

export async function readSessions(read: ReadRecords, programs: readonly MaybeArchived[]) {
	const [cycles, { sessions }] = await Promise.all([readCycles(read), readLogged(read)]);
	const session = sessionInProgress(cycles, programs, sessions);
	return { cycles, session, finished: sessions.filter((one) => one !== session) };
}

export function inProgressIn(trained: Trained): InProgress | undefined {
	const { session } = trained;
	if (!session) return undefined;
	const { cycleId, week, day, name } = session;
	return { cycleId, week, day, name, redoOf: closedBy(session, trained) };
}

export async function readInProgress(read: ReadRecords): Promise<InProgress | null> {
	return inProgressIn(await readTrained(read, await read(PROGRAM.name))) ?? null;
}

export async function readHasFinished(read: ReadRecords): Promise<boolean> {
	return (await readSessions(read, await read(PROGRAM.name))).finished.length > 0;
}

export async function readTrained(
	read: ReadRecords,
	programs: readonly MaybeArchived[]
): Promise<Trained> {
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
	const trained = await readTrained(read, plans);
	const last = startedLast(trained.cycles);
	const plan = plans.find(({ id }) => id === last?.programId);
	if (!last || !plan) return {};
	if (isFinished(last, trained)) return { finished: plan };
	const cycle = runningCycle(plans, trained);
	if (!cycle) return {};
	const days = placedDays(cycle, plan.rotation, trained);
	const currentWeek = currentWeekOf(cycle, days);
	const { session, finished } = trained;
	const inProgress = inProgressIn(trained);
	return { running: { cycle, plan, days, currentWeek, session, inProgress, finished } };
}

export const NOT_RUNNING = 'This Cycle is not running any more.';

export async function readRefusal(
	read: ReadRecords,
	cycleId: string,
	whileRunning: string
): Promise<string> {
	const { running } = await readLastCycle(read, await readPlans(read));
	return running?.cycle.id === cycleId ? whileRunning : NOT_RUNNING;
}

export async function readPlansOf(
	read: ReadRecords,
	days: readonly Pick<PlacedDay, 'copyId' | 'workoutDayId'>[]
): Promise<Shown[][]> {
	const [prescriptions, planned, joined] = await Promise.all([
		read(PRESCRIPTION.name),
		read(PLANNED_EXERCISE.name),
		readJoined(read)
	]);
	const shown = prescriptions.filter(planArrived);
	const copied = planned.filter(planArrived);
	return days.map(({ copyId, workoutDayId }) => {
		if (copyId === undefined) {
			return shown.filter((record) => record.workoutDayId === workoutDayId);
		}
		const own = copied.filter((record) => record.parentId === copyId);
		const ownPrescriptions = new Set(own.map((record) => record.prescriptionId));
		const added = joined
			.addedTo(copyId)
			.filter((record) => planArrived(record) && !ownPrescriptions.has(record.prescriptionId))
			.map((record) => ({ ...record, parentId: copyId }));
		const held: Shown[] = [...own, ...added];
		const planOf = new Set(held.map((record) => record.prescriptionId));
		const swapped = joined
			.swappedAfter(copyId)
			.filter((record) => planArrived(record) && planOf.has(record.prescriptionId))
			.map((record) => ({ ...record, parentId: copyId }));
		return shownCopies([...held, ...swapped]);
	});
}
