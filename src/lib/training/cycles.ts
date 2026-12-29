import { SAVE_FAILED } from '#lib/exercises/exercises.js';
import {
	PROGRAM,
	readPlans,
	type CommandResult,
	type ProgramPlan
} from '#lib/programs/programs.js';
import { finishFirst, type FinishFirst, type InProgress } from '#lib/problem/finish-first.js';
import type { ReadRecords, RecordWrite } from '#lib/sync/store.js';
import { newId } from '#lib/sync/uuid.js';
import { CYCLE, type Cycle } from './records.js';
import { inProgressIn, NOT_RUNNING, readTrained } from './running.js';
import {
	endedEarly,
	hasProgram,
	isFinished,
	laterThan,
	startedLast,
	weekReached
} from './state.js';
import type { TrainingStore } from './training.js';

export const STARTING_CYCLE_WEEKS = 10;
export const MAX_CYCLE_WEEKS = 52;

export interface CycleDraft {
	programId: string | undefined;
	weeks: number | undefined;
}

export interface CycleProblems {
	program?: string;
	weeks?: string;
}

export type StartResult =
	{ ok: true; id: string } | { ok: false; problem: string; problems?: CycleProblems } | FinishFirst;

export interface StartableProgram {
	id: string;
	name: string;
	perWeek: number;
}

export interface EndedCycle {
	id: string;
	programId: string;
	week: number;
}

export function startableOf(plans: readonly ProgramPlan[]): StartableProgram[] {
	return plans
		.filter((plan) => !plan.archived && plan.rotation.some((day) => day.exercises > 0))
		.map(({ id, name, perWeek }) => ({ id, name, perWeek }));
}

export async function readStartable(read: ReadRecords): Promise<StartableProgram[]> {
	return startableOf(await readPlans(read));
}

export async function readEndedEarly(read: ReadRecords): Promise<EndedCycle[]> {
	const trained = await readTrained(read, await read(PROGRAM.name));
	return endedEarly(trained).map((cycle) => ({
		id: cycle.id,
		programId: cycle.programId,
		week: weekReached(cycle, trained)
	}));
}

interface Latest {
	cycle: Cycle;
	removed: boolean;
	inProgress: InProgress | undefined;
	end: RecordWrite[];
}

async function readLatest(read: ReadRecords): Promise<Latest | undefined> {
	const programs = await read(PROGRAM.name);
	const trained = await readTrained(read, programs);
	const cycle = startedLast(trained.cycles);
	if (!cycle) return undefined;
	const fields = { endedEarlyInWeek: weekReached(cycle, trained) };
	const ended = cycle.endedEarlyInWeek !== undefined || isFinished(cycle, trained);
	return {
		cycle,
		removed: !hasProgram(cycle, programs),
		inProgress: inProgressIn(trained),
		end: ended ? [] : [{ recordType: CYCLE.name, id: cycle.id, fields }]
	};
}

export function startProblems({ programId, weeks }: CycleDraft): CycleProblems {
	const problems: CycleProblems = {};
	if (!programId) problems.program = 'Pick a Program';
	if (!weeks || weeks < 1 || !Number.isInteger(weeks))
		problems.weeks = 'Enter the number of Cycle Weeks';
	else if (weeks > MAX_CYCLE_WEEKS) problems.weeks = `Use ${MAX_CYCLE_WEEKS} Cycle Weeks or fewer`;
	return problems;
}

export async function startCycle(
	store: TrainingStore,
	now: () => number,
	draft: CycleDraft
): Promise<StartResult> {
	const problems = startProblems(draft);
	const problem = problems.program ?? problems.weeks;
	if (problem) return { ok: false, problem, problems };
	try {
		const [startable, latest] = await store.snapshot((read) =>
			Promise.all([readStartable(read), readLatest(read)])
		);
		if (latest?.inProgress) return finishFirst(latest.inProgress, 'start a new Cycle');
		const program = startable.find(({ id }) => id === draft.programId);
		if (!program) return { ok: false, problem: "This Program can't start a Cycle." };
		const id = newId();
		const fields = {
			programId: program.id,
			weeks: draft.weeks,
			perWeek: program.perWeek,
			startedAt: laterThan(latest ? [latest.cycle.startedAt] : [], now())
		};
		await store.writeMany([...(latest?.end ?? []), { recordType: CYCLE.name, id, fields }]);
		return { ok: true, id };
	} catch {
		return { ok: false, problem: SAVE_FAILED };
	}
}

export async function endCycle(
	store: TrainingStore,
	cycleId: string
): Promise<CommandResult | FinishFirst> {
	try {
		const latest = await store.snapshot(readLatest);
		if (latest?.cycle.id !== cycleId || !latest.end.length) return { ok: true };
		if (latest.removed) return { ok: false, problem: NOT_RUNNING };
		if (latest.inProgress) return finishFirst(latest.inProgress, 'end the Cycle');
		await store.writeMany(latest.end);
		return { ok: true };
	} catch {
		return { ok: false, problem: SAVE_FAILED };
	}
}
